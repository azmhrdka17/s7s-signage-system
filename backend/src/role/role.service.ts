import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditAction, AuditEntityType, AuditService } from '../audit/audit.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RoleService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async create(createRoleDto: CreateRoleDto, tenantId: string, actorUserId?: string) {
    const { name, description, isActive = true, permissionIds } = createRoleDto;

    const existingRole = await this.prisma.role.findFirst({
      where: { name, tenantId },
    });

    if (existingRole) {
      throw new ConflictException({
        message: `Role '${name}' already exists in your tenant`,
        messageKey: 'ROLE_ALREADY_EXISTS',
      });
    }

    if (permissionIds && permissionIds.length > 0) {
      const permissions = await this.prisma.permission.findMany({
        where: { id: { in: permissionIds } },
      });

      if (permissions.length !== permissionIds.length) {
        throw new BadRequestException({
          message: 'One or more permissions not found',
          messageKey: 'PERMISSION_INVALID_LIST',
        });
      }
    }

    const role = await this.prisma.role.create({
      data: {
        name,
        description,
        isActive,
        tenantId,
        isSystem: false,
        permissions: permissionIds?.length
          ? {
              create: permissionIds.map((permissionId) => ({ permissionId })),
            }
          : undefined,
      },
      include: {
        permissions: {
          include: { permission: true },
        },
      },
    });

    if (actorUserId) {
      await this.auditService.logCreate(
        actorUserId,
        tenantId,
        AuditEntityType.ROLE,
        role.id,
        { name, description, isActive, permissionIds },
        role.name,
      );
    }

    return role;
  }

  async findAll(tenantId: string) {
    const roles = await this.prisma.role.findMany({
      where: { tenantId },
      include: {
        permissions: {
          include: { permission: true },
        },
        users: {
          select: { userId: true },
        },
      },
      orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
    });

    return roles.map((role) => ({
      ...role,
      permissionCount: role.permissions.length,
      userCount: role.users.length,
    }));
  }

  async findOne(id: string, tenantId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, tenantId },
      include: {
        permissions: {
          include: { permission: true },
        },
        users: {
          include: {
            user: {
              select: { id: true, email: true, name: true, isActive: true },
            },
          },
        },
      },
    });

    if (!role) {
      throw new NotFoundException({
        message: 'Role not found',
        messageKey: 'ROLE_NOT_FOUND',
      });
    }

    return role;
  }

  async update(id: string, updateRoleDto: UpdateRoleDto, tenantId: string, actorUserId?: string) {
    const { name, description, isActive, permissionIds } = updateRoleDto;

    const existingRole = await this.prisma.role.findFirst({
      where: { id, tenantId },
    });

    if (!existingRole) {
      throw new NotFoundException({
        message: 'Role not found',
        messageKey: 'ROLE_NOT_FOUND',
      });
    }

    if (existingRole.name === 'Super Admin' && (isActive === false || (name && name !== existingRole.name))) {
      throw new BadRequestException({
        message: 'Super Admin role cannot be renamed or deactivated',
        messageKey: 'ROLE_SUPER_ADMIN_PROTECTED',
      });
    }

    if (name && name !== existingRole.name) {
      const nameExists = await this.prisma.role.findFirst({
        where: { name, tenantId, id: { not: id } },
      });

      if (nameExists) {
        throw new ConflictException({
          message: `Role '${name}' already exists in your tenant`,
          messageKey: 'ROLE_ALREADY_EXISTS',
        });
      }
    }

    if (permissionIds && permissionIds.length > 0) {
      const permissions = await this.prisma.permission.findMany({
        where: { id: { in: permissionIds } },
      });

      if (permissions.length !== permissionIds.length) {
        throw new BadRequestException({
          message: 'One or more permissions not found',
          messageKey: 'PERMISSION_INVALID_LIST',
        });
      }
    }

    const role = await this.prisma.role.update({
      where: { id },
      data: {
        name: existingRole.isSystem ? existingRole.name : name,
        description,
        isActive,
        ...(permissionIds !== undefined &&
          existingRole.name !== 'Super Admin' && {
            permissions: {
              deleteMany: {},
              create: permissionIds.map((permissionId) => ({ permissionId })),
            },
          }),
      },
      include: {
        permissions: {
          include: { permission: true },
        },
      },
    });

    if (actorUserId) {
      await this.auditService.logUpdate(
        actorUserId,
        tenantId,
        AuditEntityType.ROLE,
        id,
        { name, description, isActive, permissionIds },
        role.name,
      );
    }

    return role;
  }

  async toggleStatus(id: string, isActive: boolean, tenantId: string, actorUserId: string) {
    const existing = await this.prisma.role.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException({
        message: 'Role not found',
        messageKey: 'ROLE_NOT_FOUND',
      });
    }
    if (existing.name === 'Super Admin' && !isActive) {
      throw new BadRequestException({
        message: 'Super Admin role cannot be deactivated',
        messageKey: 'ROLE_SUPER_ADMIN_PROTECTED',
      });
    }

    const updated = await this.prisma.role.update({
      where: { id },
      data: { isActive },
      include: { permissions: { include: { permission: true } } },
    });

    await this.auditService.auditLog({
      userId: actorUserId,
      tenantId,
      action: AuditAction.STATUS_CHANGE,
      resourceType: AuditEntityType.ROLE,
      resourceId: id,
      entityName: existing.name,
      changes: { from: existing.isActive, to: isActive },
    });

    return updated;
  }

  async remove(id: string, tenantId: string, actorUserId?: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, tenantId },
      include: { users: true },
    });

    if (!role) {
      throw new NotFoundException({
        message: 'Role not found',
        messageKey: 'ROLE_NOT_FOUND',
      });
    }

    if (role.isSystem) {
      throw new BadRequestException({
        message: 'Cannot delete system role',
        messageKey: 'ROLE_SYSTEM_DELETE_FORBIDDEN',
      });
    }

    if (role.users.length > 0) {
      throw new BadRequestException({
        message: `Cannot delete role assigned to ${role.users.length} user(s).`,
        messageKey: 'ROLE_IN_USE',
      });
    }

    await this.prisma.role.delete({ where: { id } });

    if (actorUserId) {
      await this.auditService.logDelete(
        actorUserId,
        tenantId,
        AuditEntityType.ROLE,
        id,
        { name: role.name },
        role.name,
      );
    }

    return {
      message: 'Role deleted successfully',
      id,
    };
  }

  async listPermissions() {
    const permissions = await this.prisma.permission.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    const grouped = permissions.reduce((acc, perm) => {
      const cat = perm.category || perm.name.split(':')[0];
      if (!acc[cat]) {
        acc[cat] = [];
      }
      acc[cat].push(perm);
      return acc;
    }, {} as Record<string, typeof permissions>);

    return {
      all: permissions,
      grouped,
      total: permissions.length,
    };
  }
}
