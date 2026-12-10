import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLayoutDto } from './dto/create-layout.dto';
import { UpdateLayoutDto } from './dto/update-layout.dto';
import { QueryLayoutDto } from './dto/query-layout.dto';

/**
 * LayoutService - Complete Implementation
 * 
 * TASK-2-06: Layout CRUD (Create, List, Get)
 * TASK-2-07: Layout Update, Delete, Duplicate
 * 
 * Features:
 * - Layout CRUD with multi-tenant isolation
 * - Name uniqueness validation (in-app, not DB due to soft delete)
 * - Pagination & search
 * - Soft delete support
 * - Layout duplication with zones
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Injectable()
export class LayoutService {
  private readonly logger = new Logger(LayoutService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create new layout
   * Validates name uniqueness within tenant (excludes soft-deleted)
   */
  async create(dto: CreateLayoutDto, tenantId: string, userId: string) {
    // Check name uniqueness (exclude soft-deleted)
    await this.validateNameUnique(dto.name, tenantId);

    const layout = await this.prisma.layout.create({
      data: {
        tenantId,
        name: dto.name,
        resolutionWidth: dto.resolutionWidth || 1920,
        resolutionHeight: dto.resolutionHeight || 1080,
        orientation: dto.orientation || 'landscape',
        isTemplate: dto.isTemplate || false,
        createdBy: userId,
        updatedBy: userId,
      },
      include: {
        zones: true,
      },
    });

    this.logger.log(`Layout created: ${layout.id} (${layout.name}) by user ${userId}`);

    return layout;
  }

  /**
   * List layouts with pagination
   */
  async list(tenantId: string, query: QueryLayoutDto) {
    const { page = 1, limit = 20, search, publishedOnly } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      tenantId,
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
      ];
    }

    if (publishedOnly) {
      where.status = 'published';
    }

    // Get total count
    const total = await this.prisma.layout.count({ where });

    // Get paginated results
    const data = await this.prisma.layout.findMany({
      where,
      include: {
        zones: {
          orderBy: {
            zIndex: 'asc',
          },
        },
        _count: {
          select: {
            zones: true,
            screensActive: true, // Changed from screens
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
      skip,
      take: limit,
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single layout with zones
   */
  async findOne(id: string, tenantId: string) {
    const layout = await this.prisma.layout.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
      include: {
        zones: {
          orderBy: {
            zIndex: 'asc',
          },
        },
        _count: {
          select: {
            zones: true,
            screensActive: true, // Changed from screens
          },
        },
      },
    });

    if (!layout) {
      throw new NotFoundException(`Layout not found: ${id}`);
    }

    return layout;
  }

  /**
   * Update layout
   */
  async update(id: string, dto: UpdateLayoutDto, tenantId: string, userId: string) {
    // Check layout exists
    await this.findOne(id, tenantId);

    // If name changed, check uniqueness
    if (dto.name) {
      await this.validateNameUnique(dto.name, tenantId, id);
    }

    const layout = await this.prisma.layout.update({
      where: { id },
      data: {
        ...dto,
        updatedBy: userId,
      },
      include: {
        zones: {
          orderBy: {
            zIndex: 'asc',
          },
        },
      },
    });

    this.logger.log(`Layout updated: ${id} by user ${userId}`);

    return layout;
  }

  /**
   * Delete layout (soft delete)
   */
  async delete(id: string, tenantId: string, userId: string) {
    // Check layout exists
    const layout = await this.findOne(id, tenantId);

    // Check if layout is assigned to screens
    const screenCount = await this.prisma.screen.count({
      where: {
        activeLayoutId: id,
      },
    });

    if (screenCount > 0) {
      throw new ConflictException(
        `Cannot delete layout: assigned to ${screenCount} screen(s). Unassign first.`,
      );
    }

    // Soft delete
    await this.prisma.layout.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    this.logger.log(`Layout deleted: ${id} by user ${userId}`);

    return {
      message: 'Layout deleted successfully',
      id,
    };
  }

  /**
   * Duplicate layout (copy with zones)
   */
  async duplicate(id: string, tenantId: string, userId: string) {
    // Get original layout with zones
    const original = await this.prisma.layout.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
      include: {
        zones: true, // Include zones for copying
      },
    });

    if (!original) {
      throw new NotFoundException(`Layout not found: ${id}`);
    }

    // Generate new name
    const newName = await this.generateDuplicateName(original.name, tenantId);

    // Create new layout
    const newLayout = await this.prisma.layout.create({
      data: {
        tenantId,
        name: newName,
        resolutionWidth: original.resolutionWidth,
        resolutionHeight: original.resolutionHeight,
        orientation: original.orientation,
        isTemplate: false, // Copies are not templates
        createdBy: userId,
        updatedBy: userId,
        // Copy zones
        zones: {
          create: original.zones.map((zone) => ({
            name: zone.name,
            x: zone.x,
            y: zone.y,
            width: zone.width,
            height: zone.height,
            zIndex: zone.zIndex,
            widgetType: zone.widgetType, // Changed from mediaType
            playlistId: zone.playlistId,
            widgetConfig: zone.widgetConfig,
            zoneConfig: zone.zoneConfig,
          })),
        },
      },
      include: {
        zones: {
          orderBy: {
            zIndex: 'asc',
          },
        },
      },
    });

    this.logger.log(
      `Layout duplicated: ${id} -> ${newLayout.id} (${newLayout.name}) by user ${userId}`,
    );

    return newLayout;
  }

  /**
   * Validate layout name uniqueness within tenant (excludes soft-deleted)
   */
  private async validateNameUnique(
    name: string,
    tenantId: string,
    excludeId?: string,
  ) {
    const where: any = {
      tenantId,
      name,
      deletedAt: null,
    };

    if (excludeId) {
      where.id = { not: excludeId };
    }

    const existing = await this.prisma.layout.findFirst({ where });

    if (existing) {
      throw new ConflictException(
        `Layout name "${name}" already exists in this tenant`,
      );
    }
  }

  /**
   * Generate unique name for duplicate
   */
  private async generateDuplicateName(
    originalName: string,
    tenantId: string,
  ): Promise<string> {
    let counter = 1;
    let newName = `${originalName} (Copy)`;

    // Keep incrementing until we find unique name
    while (true) {
      const exists = await this.prisma.layout.findFirst({
        where: {
          tenantId,
          name: newName,
          deletedAt: null,
        },
      });

      if (!exists) {
        return newName;
      }

      counter++;
      newName = `${originalName} (Copy ${counter})`;
    }
  }

  /**
   * Publish layout (create snapshot with stable media paths)
   * TASK-2-09: Layout Publish
   */
  async publish(id: string, tenantId: string, userId: string) {
    // Get layout with zones and relations
    const layout = await this.prisma.layout.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
      include: {
        zones: {
          include: {
            playlist: {
              include: {
                items: {
                  include: {
                    mediaAsset: {
                      include: {
                        mediaType: true,
                      },
                    },
                  },
                  orderBy: {
                    orderIndex: 'asc',
                  },
                },
              },
            },
          },
          orderBy: {
            zIndex: 'asc',
          },
        },
      },
    });

    if (!layout) {
      throw new NotFoundException(`Layout not found: ${id}`);
    }

    // Validate: All zones must have widgetType XOR playlistId
    const invalidZones = layout.zones.filter((zone) => {
      const hasWidget = !!zone.widgetType;
      const hasPlaylist = !!zone.playlistId;
      return !(hasWidget !== hasPlaylist); // XOR: exactly one must be true
    });

    if (invalidZones.length > 0) {
      const zoneNames = invalidZones.map((z) => z.name).join(', ');
      throw new BadRequestException(
        `Cannot publish: These zones must have either widgetType OR playlistId (not both, not neither): ${zoneNames}`,
      );
    }

    // Create snapshot with stable media paths
    const snapshot = {
      version: '1.0',
      publishedAt: new Date().toISOString(),
      resolutionWidth: layout.resolutionWidth,
      resolutionHeight: layout.resolutionHeight,
      orientation: layout.orientation,
      zones: layout.zones.map((zone) => ({
        id: zone.id,
        name: zone.name,
        x: zone.x,
        y: zone.y,
        width: zone.width,
        height: zone.height,
        zIndex: zone.zIndex,
        zoneConfig: zone.zoneConfig,
        // Widget or Playlist
        ...(zone.widgetType
          ? {
              type: 'widget',
              widgetType: zone.widgetType,
              widgetConfig: zone.widgetConfig,
            }
          : {
              type: 'playlist',
              playlistId: zone.playlistId,
              playlistName: zone.playlist?.name,
              items: zone.playlist?.items.map((item) => ({
                id: item.id,
                orderIndex: item.orderIndex,
                durationSeconds: item.durationSec, // Schema field is durationSec
                // Stable media path (not presigned URL)
                mediaUrl: `/api/v1/media/${item.mediaAssetId}/file`,
                mediaType: item.mediaAsset.mediaType.name,
                mediaTitle: item.mediaAsset.title,
                mediaMimetype: item.mediaAsset.mimetype,
              })),
            }),
      })),
    };

    // Update layout: set published status and store snapshot
    const published = await this.prisma.layout.update({
      where: { id },
      data: {
        status: 'published',
        layoutSnapshot: snapshot,
        updatedBy: userId,
      },
      include: {
        zones: true,
      },
    });

    this.logger.log(`Layout published: ${id} by user ${userId}`);

    // TODO: Emit WebSocket event 'layout:changed' to screens (TASK-2-13)
    // For now, return success
    return {
      message: 'Layout published successfully',
      layout: published,
      snapshot,
    };
  }
}
