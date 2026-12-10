/**
 * TASK-1-04: PrismaService with Soft Delete Extension
 * 
 * Implements:
 * - Soft delete for User, MediaAsset, Layout (deleted_at column)
 * - Auto-filter deleted records (WHERE deleted_at IS NULL)
 * - Support include_deleted bypass for admin queries
 * - Uses Prisma $extends (not deprecated $use middleware)
 * 
 * @author AI Assistant
 * @date 2024-11-19
 */

import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super({
      log: ['query', 'error', 'warn'],
    });

    // Apply soft delete extension
    return this.withSoftDelete() as this;
  }

  async onModuleInit() {
    await this.$connect();
    console.log('✅ Prisma connected to database');
  }

  async onModuleDestroy() {
    await this.$disconnect();
    console.log('👋 Prisma disconnected from database');
  }

  /**
   * Soft Delete Extension
   * 
   * Applies to: User, MediaAsset, Layout (models with deleted_at column)
   * 
   * Behavior:
   * - findMany/findFirst/findUnique: Auto-filter WHERE deleted_at IS NULL
   * - delete: Transform to UPDATE deleted_at = NOW()
   * - Support bypass with { include_deleted: true } in query
   * 
   * Note: Uses $extends (Prisma 5.0+), not deprecated $use middleware
   */
  private withSoftDelete() {
    return this.$extends({
      name: 'softDelete',
      query: {
        // Apply to User model
        user: {
          async findUnique({ args, query }) {
            // If include_deleted is explicitly true, don't filter
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            // Otherwise, filter out deleted records
            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async findFirst({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async findMany({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async delete({ args, query }) {
            // Transform delete to soft delete (update deleted_at)
            return (this as any).user.update({
              ...args,
              data: {
                deletedAt: new Date(),
              },
            });
          },

          async deleteMany({ args, query }) {
            // Transform deleteMany to soft delete (update deleted_at)
            return (this as any).user.updateMany({
              ...args,
              data: {
                deletedAt: new Date(),
              },
            });
          },
        },

        // Apply to MediaAsset model
        mediaAsset: {
          async findUnique({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async findFirst({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async findMany({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async delete({ args, query }) {
            return (this as any).mediaAsset.update({
              ...args,
              data: {
                deletedAt: new Date(),
              },
            });
          },

          async deleteMany({ args, query }) {
            return (this as any).mediaAsset.updateMany({
              ...args,
              data: {
                deletedAt: new Date(),
              },
            });
          },
        },

        // Apply to Layout model
        layout: {
          async findUnique({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async findFirst({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async findMany({ args, query }) {
            if ((args as any).include_deleted) {
              delete (args as any).include_deleted;
              return query(args);
            }

            args.where = {
              ...args.where,
              deletedAt: null,
            };
            return query(args);
          },

          async delete({ args, query }) {
            return (this as any).layout.update({
              ...args,
              data: {
                deletedAt: new Date(),
              },
            });
          },

          async deleteMany({ args, query }) {
            return (this as any).layout.updateMany({
              ...args,
              data: {
                deletedAt: new Date(),
              },
            });
          },
        },
      },
    });
  }

  /**
   * Helper: Hard delete a soft-deleted record
   * Use for cleanup/admin purposes only
   */
  async hardDelete(model: 'user' | 'mediaAsset' | 'layout', id: string) {
    // @ts-ignore - access base model without extension
    return this[model].delete({
      where: { id },
    });
  }

  /**
   * Helper: Restore a soft-deleted record
   */
  async restore(model: 'user' | 'mediaAsset' | 'layout', id: string) {
    // @ts-ignore
    return this[model].update({
      where: { id },
      data: { deletedAt: null },
    });
  }
}

/**
 * USAGE EXAMPLES:
 * 
 * // Normal queries automatically filter deleted records
 * const users = await prisma.user.findMany(); // WHERE deleted_at IS NULL
 * 
 * // Soft delete
 * await prisma.user.delete({ where: { id } }); // UPDATE deleted_at = NOW()
 * 
 * // Include deleted records (admin query)
 * const allUsers = await prisma.user.findMany({ include_deleted: true });
 * 
 * // Restore deleted record
 * await prisma.restore('user', userId);
 * 
 * // Hard delete (permanent)
 * await prisma.hardDelete('user', userId);
 */
