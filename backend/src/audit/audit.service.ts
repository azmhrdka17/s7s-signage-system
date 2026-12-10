import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGIN_FAILED = 'LOGIN_FAILED',
  LOGOUT = 'LOGOUT',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  PASSWORD_RESET = 'PASSWORD_RESET',
  STATUS_CHANGE = 'STATUS_CHANGE',
  PUBLISH = 'PUBLISH',
  APPROVE = 'APPROVE',
  REJECT = 'REJECT',
  REMOTE_COMMAND = 'REMOTE_COMMAND',
}

export enum AuditEntityType {
  USER = 'USER',
  ROLE = 'ROLE',
  SETTING = 'SETTING',
  MEDIA_ASSET = 'MEDIA_ASSET',
  LAYOUT = 'LAYOUT',
  PLAYLIST = 'PLAYLIST',
  SCREEN = 'SCREEN',
  ADVERTISER = 'ADVERTISER',
  CAMPAIGN = 'CAMPAIGN',
  ALERT_RULE = 'ALERT_RULE',
}

export interface AuditLogParams {
  userId?: string | null;
  tenantId: string;
  action: AuditAction | string;
  resourceType: AuditEntityType | string;
  resourceId?: string | null;
  entityName?: string | null;
  changes?: Record<string, any> | null;
  ipAddress?: string;
  userAgent?: string;
}

export interface QueryAuditLogParams {
  tenantId: string;
  page?: number;
  limit?: number;
  action?: string;
  resourceType?: string;
  userId?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async auditLog(params: AuditLogParams): Promise<void> {
    const {
      userId,
      tenantId,
      action,
      resourceType,
      resourceId,
      entityName,
      changes,
      ipAddress,
      userAgent,
    } = params;

    try {
      await this.prisma.auditLog.create({
        data: {
          userId: userId ?? null,
          tenantId,
          action,
          resourceType,
          resourceId: resourceId ?? null,
          entityName: entityName ?? null,
          changes: changes ?? undefined,
          ipAddress: ipAddress ?? null,
          userAgent: userAgent ?? null,
        },
      });
    } catch (error) {
      console.error('[AuditService] Failed to log audit event:', error);
    }
  }

  async findAll(query: QueryAuditLogParams) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {
      tenantId: query.tenantId,
    };

    if (query.action) {
      where.action = query.action;
    }
    if (query.resourceType) {
      where.resourceType = query.resourceType;
    }
    if (query.userId) {
      where.userId = query.userId;
    }
    if (query.search) {
      where.OR = [
        { entityName: { contains: query.search } },
        { resourceId: { contains: query.search } },
        { user: { name: { contains: query.search } } },
        { user: { email: { contains: query.search } } },
      ];
    }
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) {
        where.createdAt.gte = new Date(query.dateFrom);
      }
      if (query.dateTo) {
        const end = new Date(query.dateTo);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const [total, items] = await Promise.all([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async logCreate(
    userId: string,
    tenantId: string,
    resourceType: AuditEntityType | string,
    resourceId: string,
    changes?: Record<string, any>,
    entityName?: string,
  ): Promise<void> {
    return this.auditLog({
      userId,
      tenantId,
      action: AuditAction.CREATE,
      resourceType,
      resourceId,
      entityName,
      changes,
    });
  }

  async logUpdate(
    userId: string,
    tenantId: string,
    resourceType: AuditEntityType | string,
    resourceId: string,
    changes?: Record<string, any>,
    entityName?: string,
  ): Promise<void> {
    return this.auditLog({
      userId,
      tenantId,
      action: AuditAction.UPDATE,
      resourceType,
      resourceId,
      entityName,
      changes,
    });
  }

  async logDelete(
    userId: string,
    tenantId: string,
    resourceType: AuditEntityType | string,
    resourceId: string,
    changes?: Record<string, any>,
    entityName?: string,
  ): Promise<void> {
    return this.auditLog({
      userId,
      tenantId,
      action: AuditAction.DELETE,
      resourceType,
      resourceId,
      entityName,
      changes,
    });
  }
}
