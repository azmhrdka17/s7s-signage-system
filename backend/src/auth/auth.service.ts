import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditAction, AuditEntityType, AuditService } from '../audit/audit.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './strategies/jwt.strategy';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    tenantId: string;
    locale: string;
    mustChangePassword: boolean;
  };
  roles: string[];
  permissions: string[];
}

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private auditService: AuditService,
  ) {}

  async login(loginDto: LoginDto, meta?: RequestMeta): Promise<LoginResponse> {
    const { email, password } = loginDto;

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        tenant: true,
        roles: {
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
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        message: 'Invalid email or password',
        messageKey: 'AUTH_INVALID_CREDENTIALS',
      });
    }

    if (!user.isActive || !user.tenant?.isActive) {
      await this.auditService.auditLog({
        userId: user.id,
        tenantId: user.tenantId,
        action: AuditAction.LOGIN_FAILED,
        resourceType: AuditEntityType.USER,
        resourceId: user.id,
        entityName: user.email,
        changes: { reason: 'account_inactive' },
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw new ForbiddenException({
        message: 'Account is deactivated. Please contact your administrator.',
        messageKey: 'AUTH_ACCOUNT_DISABLED',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      await this.auditService.auditLog({
        userId: user.id,
        tenantId: user.tenantId,
        action: AuditAction.LOGIN_FAILED,
        resourceType: AuditEntityType.USER,
        resourceId: user.id,
        entityName: user.email,
        changes: { reason: 'invalid_password' },
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      throw new UnauthorizedException({
        message: 'Invalid email or password',
        messageKey: 'AUTH_INVALID_CREDENTIALS',
      });
    }

    if (user.mustChangePassword) {
      const tempToken = this.generateTempToken(user.id, user.email, user.tenantId);

      throw new ForbiddenException({
        statusCode: 403,
        message: 'Password change required',
        messageKey: 'AUTH_MUST_CHANGE_PASSWORD',
        tempToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          tenantId: user.tenantId,
          locale: user.locale,
        },
      });
    }

    const roles = user.roles
      .filter((ur) => ur.role?.isActive)
      .map((ur) => ur.role.name);
    const permissions = this.extractPermissions(user);

    const accessToken = this.generateAccessToken({
      sub: user.id,
      tenantId: user.tenantId,
      email: user.email,
      permissions,
      type: 'access',
    });

    const refreshToken = await this.generateRefreshToken(user.id);

    await this.auditService.auditLog({
      userId: user.id,
      tenantId: user.tenantId,
      action: AuditAction.LOGIN,
      resourceType: AuditEntityType.USER,
      resourceId: user.id,
      entityName: user.email,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        tenantId: user.tenantId,
        locale: user.locale,
        mustChangePassword: user.mustChangePassword,
      },
      roles,
      permissions,
    };
  }

  private generateAccessToken(payload: JwtPayload): string {
    return this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
    });
  }

  private generateTempToken(userId: string, email: string, tenantId: string): string {
    return this.jwtService.sign(
      {
        sub: userId,
        email,
        tenantId,
        permissions: [],
        type: 'temp',
      } as JwtPayload,
      {
        secret: process.env.JWT_SECRET,
        expiresIn: '10m',
      },
    );
  }

  private async generateRefreshToken(userId: string): Promise<string> {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const expiryDays = Math.max(1, Number(process.env.JWT_REFRESH_EXPIRY_DAYS) || 7);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiryDays);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });

    return token;
  }

  private extractPermissions(user: any): string[] {
    const permissionSet = new Set<string>();
    for (const userRole of user.roles || []) {
      if (!userRole.role?.isActive) continue;
      for (const rolePermission of userRole.role.permissions || []) {
        permissionSet.add(rolePermission.permission.name);
      }
    }
    return Array.from(permissionSet);
  }

  async validateRefreshToken(token: string) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const refreshToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            tenant: true,
            roles: {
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
            },
          },
        },
      },
    });

    if (!refreshToken) {
      throw new UnauthorizedException({
        message: 'Invalid refresh token',
        messageKey: 'AUTH_INVALID_REFRESH_TOKEN',
      });
    }

    if (refreshToken.expiresAt < new Date()) {
      await this.prisma.refreshToken.delete({
        where: { id: refreshToken.id },
      });
      throw new UnauthorizedException({
        message: 'Refresh token expired',
        messageKey: 'AUTH_REFRESH_EXPIRED',
      });
    }

    if (!refreshToken.user || !refreshToken.user.isActive || !refreshToken.user.tenant?.isActive) {
      await this.prisma.refreshToken.delete({
        where: { id: refreshToken.id },
      });
      throw new UnauthorizedException({
        message: 'Account is inactive',
        messageKey: 'AUTH_ACCOUNT_DISABLED',
      });
    }

    return refreshToken.user;
  }

  async refreshAccessToken(token: string): Promise<{
    accessToken: string;
    refreshToken: string;
    roles: string[];
    permissions: string[];
  }> {
    const user = await this.validateRefreshToken(token);
    const roles = user.roles
      .filter((ur: any) => ur.role?.isActive)
      .map((ur: any) => ur.role.name);
    const permissions = this.extractPermissions(user);

    const accessToken = this.generateAccessToken({
      sub: user.id,
      tenantId: user.tenantId,
      email: user.email,
      permissions,
      type: 'access',
    });

    const newRefreshToken = await this.generateRefreshToken(user.id);

    const oldTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await this.prisma.refreshToken.deleteMany({
      where: { tokenHash: oldTokenHash },
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
      roles,
      permissions,
    };
  }

  async revokeRefreshToken(
    token: string,
    userId: string,
    tenantId?: string,
    meta?: RequestMeta,
  ): Promise<boolean> {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const result = await this.prisma.refreshToken.deleteMany({
      where: { tokenHash, userId },
    });

    if (tenantId) {
      await this.auditService.auditLog({
        userId,
        tenantId,
        action: AuditAction.LOGOUT,
        resourceType: AuditEntityType.USER,
        resourceId: userId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
    }

    return result.count > 0;
  }

  async revokeAllRefreshTokens(
    userId: string,
    tenantId?: string,
    meta?: RequestMeta,
  ): Promise<number> {
    const result = await this.prisma.refreshToken.deleteMany({
      where: { userId },
    });

    if (tenantId) {
      await this.auditService.auditLog({
        userId,
        tenantId,
        action: AuditAction.LOGOUT,
        resourceType: AuditEntityType.USER,
        resourceId: userId,
        changes: { allSessions: true },
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
    }

    return result.count;
  }
}
