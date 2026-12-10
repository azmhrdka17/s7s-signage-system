import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditAction, AuditEntityType, AuditService } from '../audit/audit.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';

@Injectable()
export class UserService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  private getSaltRounds(): number {
    return Math.max(8, Number(process.env.BCRYPT_ROUNDS) || 10);
  }

  async create(createUserDto: CreateUserDto, tenantId: string, actorUserId?: string) {
    const { email, password, name, roleIds, isActive = true, mustChangePassword = true, locale = 'id' } =
      createUserDto;

    const existingUser = await (this.prisma.user as any).findUnique({
      where: { email },
      include_deleted: true,
    });

    if (existingUser) {
      if (existingUser.deletedAt) {
        throw new ConflictException({
          message: 'Email already exists on a deleted user. Use another email.',
          messageKey: 'USER_EMAIL_DELETED_CONFLICT',
        });
      }
      throw new ConflictException({
        message: 'Email already exists',
        messageKey: 'USER_EMAIL_EXISTS',
      });
    }

    if (roleIds && roleIds.length > 0) {
      const roles = await this.prisma.role.findMany({
        where: { id: { in: roleIds }, tenantId },
      });

      if (roles.length !== roleIds.length) {
        throw new BadRequestException({
          message: 'One or more roles not found in your tenant',
          messageKey: 'ROLE_INVALID_LIST',
        });
      }
    }

    const passwordHash = await bcrypt.hash(password, this.getSaltRounds());

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        tenantId,
        isActive,
        locale,
        mustChangePassword,
        roles: roleIds?.length
          ? {
              create: roleIds.map((roleId) => ({ roleId })),
            }
          : undefined,
      },
      include: {
        roles: {
          include: { role: true },
        },
      },
    });

    if (actorUserId) {
      await this.auditService.logCreate(
        actorUserId,
        tenantId,
        AuditEntityType.USER,
        user.id,
        { email: user.email, name: user.name, isActive: user.isActive, roleIds },
        user.email,
      );
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async findAll(query: QueryUserDto, tenantId: string) {
    const {
      page = 1,
      limit = 10,
      search,
      isActive,
      roleId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;
    const skip = (page - 1) * limit;

    const where: any = { tenantId };

    if (typeof isActive === 'boolean') {
      where.isActive = isActive;
    }

    if (roleId) {
      where.roles = {
        some: { roleId },
      };
    }

    if (search) {
      where.OR = [
        { email: { contains: search } },
        { name: { contains: search } },
      ];
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          roles: {
            include: { role: true },
          },
        },
      }),
    ]);

    return {
      data: users.map(({ passwordHash: _, ...u }) => u),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(id: string, tenantId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, tenantId },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException({
        message: 'User not found',
        messageKey: 'USER_NOT_FOUND',
      });
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async update(id: string, updateUserDto: UpdateUserDto, tenantId: string, actorUserId?: string) {
    const { email, name, isActive, mustChangePassword, locale, roleIds } = updateUserDto;

    const existingUser = await this.prisma.user.findFirst({
      where: { id, tenantId },
      include: { roles: true },
    });

    if (!existingUser) {
      throw new NotFoundException({
        message: 'User not found',
        messageKey: 'USER_NOT_FOUND',
      });
    }

    if (actorUserId && actorUserId === id && isActive === false) {
      throw new BadRequestException({
        message: 'Cannot deactivate your own account',
        messageKey: 'USER_CANNOT_SELF_DEACTIVATE',
      });
    }

    if (email && email !== existingUser.email) {
      const emailExists = await (this.prisma.user as any).findUnique({
        where: { email },
        include_deleted: true,
      });

      if (emailExists) {
        throw new ConflictException({
          message: 'Email already exists',
          messageKey: 'USER_EMAIL_EXISTS',
        });
      }
    }

    if (roleIds && roleIds.length > 0) {
      const roles = await this.prisma.role.findMany({
        where: { id: { in: roleIds }, tenantId },
      });

      if (roles.length !== roleIds.length) {
        throw new BadRequestException({
          message: 'One or more roles not found in your tenant',
          messageKey: 'ROLE_INVALID_LIST',
        });
      }
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        email,
        name,
        isActive,
        mustChangePassword,
        locale,
        ...(roleIds !== undefined && {
          roles: {
            deleteMany: {},
            create: roleIds.map((roleId) => ({ roleId })),
          },
        }),
      },
      include: {
        roles: {
          include: { role: true },
        },
      },
    });

    if (isActive === false) {
      await this.prisma.refreshToken.deleteMany({ where: { userId: id } });
    }

    if (actorUserId) {
      await this.auditService.logUpdate(
        actorUserId,
        tenantId,
        AuditEntityType.USER,
        id,
        { email, name, isActive, roleIds },
        user.email,
      );
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  async toggleStatus(id: string, isActive: boolean, tenantId: string, actorUserId: string) {
    if (actorUserId === id && !isActive) {
      throw new BadRequestException({
        message: 'Cannot deactivate your own account',
        messageKey: 'USER_CANNOT_SELF_DEACTIVATE',
      });
    }

    const existing = await this.prisma.user.findFirst({ where: { id, tenantId } });
    if (!existing) {
      throw new NotFoundException({
        message: 'User not found',
        messageKey: 'USER_NOT_FOUND',
      });
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive },
      include: { roles: { include: { role: true } } },
    });

    if (!isActive) {
      await this.prisma.refreshToken.deleteMany({ where: { userId: id } });
    }

    await this.auditService.auditLog({
      userId: actorUserId,
      tenantId,
      action: AuditAction.STATUS_CHANGE,
      resourceType: AuditEntityType.USER,
      resourceId: id,
      entityName: existing.email,
      changes: { from: existing.isActive, to: isActive },
    });

    const { passwordHash: _, ...userWithoutPassword } = updated;
    return userWithoutPassword;
  }

  async remove(id: string, tenantId: string, actorUserId?: string) {
    if (actorUserId && actorUserId === id) {
      throw new BadRequestException({
        message: 'Cannot delete your own account',
        messageKey: 'USER_CANNOT_SELF_DELETE',
      });
    }

    const user = await this.prisma.user.findFirst({ where: { id, tenantId } });
    if (!user) {
      throw new NotFoundException({
        message: 'User not found',
        messageKey: 'USER_NOT_FOUND',
      });
    }

    await this.prisma.user.delete({ where: { id } });
    await this.prisma.refreshToken.deleteMany({ where: { userId: id } });

    if (actorUserId) {
      await this.auditService.logDelete(
        actorUserId,
        tenantId,
        AuditEntityType.USER,
        id,
        { email: user.email },
        user.email,
      );
    }

    return {
      message: 'User deleted successfully',
      id,
    };
  }

  async resetPassword(id: string, tenantId: string, actorUserId?: string) {
    const user = await this.prisma.user.findFirst({ where: { id, tenantId } });
    if (!user) {
      throw new NotFoundException({
        message: 'User not found',
        messageKey: 'USER_NOT_FOUND',
      });
    }

    const tempPassword = crypto.randomBytes(8).toString('base64url').slice(0, 12);
    const passwordHash = await bcrypt.hash(tempPassword, this.getSaltRounds());

    await this.prisma.user.update({
      where: { id },
      data: {
        passwordHash,
        mustChangePassword: true,
      },
    });

    await this.prisma.refreshToken.deleteMany({ where: { userId: id } });

    if (actorUserId) {
      await this.auditService.auditLog({
        userId: actorUserId,
        tenantId,
        action: AuditAction.PASSWORD_RESET,
        resourceType: AuditEntityType.USER,
        resourceId: id,
        entityName: user.email,
      });
    }

    return {
      message: 'Password reset successfully',
      tempPassword,
      userId: id,
    };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        roles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
        tenant: true,
      },
    });

    if (!user) {
      throw new NotFoundException({
        message: 'User not found',
        messageKey: 'USER_NOT_FOUND',
      });
    }

    const roles = user.roles.filter((ur) => ur.role?.isActive).map((ur) => ur.role.name);
    const permissionSet = new Set<string>();
    for (const ur of user.roles) {
      if (!ur.role?.isActive) continue;
      for (const rp of ur.role.permissions) {
        permissionSet.add(rp.permission.name);
      }
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return {
      ...userWithoutPassword,
      roleNames: roles,
      permissions: Array.from(permissionSet),
    };
  }

  async updateLocale(userId: string, locale: string) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: { locale },
      select: { id: true, locale: true },
    });
    return updated;
  }

  async changePassword(
    userId: string,
    currentPassword: string | undefined,
    newPassword: string,
    confirmPassword: string,
    isTemporaryToken: boolean,
  ) {
    if (newPassword !== confirmPassword) {
      throw new BadRequestException({
        message: 'New password and confirm password do not match',
        messageKey: 'USER_PASSWORD_MISMATCH',
      });
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException({
        message: 'User not found',
        messageKey: 'USER_NOT_FOUND',
      });
    }

    if (!isTemporaryToken) {
      if (!currentPassword) {
        throw new BadRequestException({
          message: 'Current password is required',
          messageKey: 'USER_CURRENT_PASSWORD_REQUIRED',
        });
      }

      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isCurrentPasswordValid) {
        throw new BadRequestException({
          message: 'Current password is incorrect',
          messageKey: 'USER_CURRENT_PASSWORD_INVALID',
        });
      }
    }

    const newPasswordHash = await bcrypt.hash(newPassword, this.getSaltRounds());

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
        mustChangePassword: false,
      },
    });

    await this.prisma.refreshToken.deleteMany({ where: { userId } });

    await this.auditService.auditLog({
      userId,
      tenantId: user.tenantId,
      action: AuditAction.PASSWORD_CHANGE,
      resourceType: AuditEntityType.USER,
      resourceId: userId,
      entityName: user.email,
    });

    return {
      message: 'Password changed successfully. Please login again.',
      messageKey: 'USER_PASSWORD_CHANGED',
    };
  }
}
