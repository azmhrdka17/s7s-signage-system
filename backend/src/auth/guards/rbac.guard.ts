import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import { CurrentUserPayload } from '../decorators/current-user.decorator';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const user = request.user as CurrentUserPayload;

    if (user && user.tokenType === 'temp') {
      const path = request.route?.path || request.url || '';
      const method = request.method;
      const isPasswordChangeEndpoint =
        path.includes('/users/me/password') && method === 'PUT';

      if (!isPasswordChangeEndpoint) {
        throw new ForbiddenException({
          message: 'Temporary token can only access password change endpoint.',
          messageKey: 'AUTH_TEMP_TOKEN_RESTRICTED',
        });
      }
      return true;
    }

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    if (!user) {
      throw new ForbiddenException({
        message: 'User not authenticated',
        messageKey: 'AUTH_UNAUTHENTICATED',
      });
    }

    const userPermissions = await this.loadUserPermissions(user.userId);
    
    // Fallback: If user has 'resource:manage', grant all 'resource:*' permissions
    const managedResources = userPermissions
      .filter((p) => p.endsWith(':manage'))
      .map((p) => p.split(':')[0]);
    
    const effectivePermissions = new Set([...userPermissions]);
    for (const resource of managedResources) {
      requiredPermissions.forEach((required) => {
        // Handle both colon and dot notation for compatibility
        const reqResource = required.includes(':') ? required.split(':')[0] : required.split('.')[0];
        if (reqResource === resource) {
          effectivePermissions.add(required);
        }
      });
    }
    
    const hasAllPermissions = requiredPermissions.every((permission) =>
      effectivePermissions.has(permission),
    );

    if (!hasAllPermissions) {
      const missing = requiredPermissions.filter(
        (p) => !effectivePermissions.has(p),
      );
      throw new ForbiddenException({
        message: `Insufficient permissions. Missing: ${missing.join(', ')}`,
        messageKey: 'AUTH_FORBIDDEN',
      });
    }

    return true;
  }

  async loadUserPermissions(userId: string): Promise<string[]> {
    const userRoles = await this.prisma.userRole.findMany({
      where: { userId },
      include: {
        role: {
          include: {
            permissions: {
              include: {
                permission: true,
              },
            },
          },
        },
      },
    });

    const permissionSet = new Set<string>();
    for (const userRole of userRoles) {
      if (!userRole.role?.isActive) continue;
      for (const rolePermission of userRole.role.permissions) {
        permissionSet.add(rolePermission.permission.name);
      }
    }

    return Array.from(permissionSet);
  }
}
