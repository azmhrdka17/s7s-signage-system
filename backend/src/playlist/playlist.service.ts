import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePlaylistDto,
  UpdatePlaylistDto,
  QueryPlaylistDto,
  AddPlaylistItemDto,
  ReorderPlaylistItemsDto,
} from './dto';

/**
 * PlaylistService - Complete Implementation
 *
 * TASK-2-10: Playlist CRUD
 * TASK-2-11: Playlist Items Management
 *
 * Features:
 * - Playlist CRUD with multi-tenant isolation
 * - Add/remove media items
 * - Reorder items
 * - Duration per item
 * - Dependency check (used in zones)
 *
 * @author AI Assistant
 * @date 2026-11-16
 */
@Injectable()
export class PlaylistService {
  private readonly logger = new Logger(PlaylistService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create new playlist
   */
  async create(dto: CreatePlaylistDto, tenantId: string) {
    const playlist = await this.prisma.playlist.create({
      data: {
        name: dto.name,
        description: dto.description,
        isActive: dto.isActive ?? true,
        tenantId,
      },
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
    });

    this.logger.log(
      `Playlist created: ${playlist.id} (${playlist.name}) in tenant ${tenantId}`,
    );

    return playlist;
  }

  /**
   * List playlists with pagination
   */
  async list(tenantId: string, query: QueryPlaylistDto) {
    const { page = 1, limit = 20, search } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      tenantId,
    };

    if (search) {
      where.name = { contains: search };
    }

    // Execute query with count
    const [playlists, total] = await Promise.all([
      this.prisma.playlist.findMany({
        where,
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
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.playlist.count({ where }),
    ]);

    // Add computed fields
    const playlistsWithMetadata = playlists.map((playlist) => ({
      ...playlist,
      itemCount: playlist.items.length,
      totalDurationSeconds: playlist.items.reduce((sum, item) => sum + item.durationSec, 0),
    }));

    return {
      data: playlistsWithMetadata,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single playlist by ID
   */
  async findOne(id: string, tenantId: string) {
    const playlist = await this.prisma.playlist.findFirst({
      where: {
        id,
        tenantId,
      },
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
    });

    if (!playlist) {
      throw new NotFoundException(`Playlist with ID ${id} not found`);
    }

    return playlist;
  }

  /**
   * Update playlist
   */
  async update(id: string, dto: UpdatePlaylistDto, tenantId: string) {
    // Check existence
    await this.findOne(id, tenantId);

    const updateData: any = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;

    const playlist = await this.prisma.playlist.update({
      where: { id },
      data: updateData,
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
    });

    this.logger.log(`Playlist updated: ${id} (${playlist.name})`);

    return playlist;
  }

  /**
   * Delete playlist (check if used in zones first)
   */
  async delete(id: string, tenantId: string) {
    // Check existence
    await this.findOne(id, tenantId);

    // Check if playlist is used in any zones
    const zonesCount = await this.prisma.layoutZone.count({
      where: { playlistId: id },
    });

    if (zonesCount > 0) {
      throw new ConflictException(
        `Cannot delete playlist: used in ${zonesCount} layout zone(s)`,
      );
    }

    await this.prisma.playlist.delete({
      where: { id },
    });

    this.logger.log(`Playlist deleted: ${id}`);
  }

  /**
   * Add item to playlist
   */
  async addItem(id: string, dto: AddPlaylistItemDto, tenantId: string) {
    // Check playlist exists
    await this.findOne(id, tenantId);

    // Check media asset exists and belongs to same tenant
    const mediaAsset = await this.prisma.mediaAsset.findFirst({
      where: {
        id: dto.mediaAssetId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!mediaAsset) {
      throw new NotFoundException(
        `Media asset with ID ${dto.mediaAssetId} not found`,
      );
    }

    // Get current max order index
    const maxOrderItem = await this.prisma.playlistItem.findFirst({
      where: { playlistId: id },
      orderBy: { orderIndex: 'desc' },
      select: { orderIndex: true },
    });

    const nextOrderIndex = (maxOrderItem?.orderIndex ?? -1) + 1;

    // Create item
    const item = await this.prisma.playlistItem.create({
      data: {
        playlistId: id,
        mediaAssetId: dto.mediaAssetId,
        durationSec: dto.durationSec,
        orderIndex: nextOrderIndex,
      },
      include: {
        mediaAsset: {
          include: {
            mediaType: true,
          },
        },
      },
    });

    this.logger.log(
      `Item added to playlist ${id}: ${item.id} (${mediaAsset.title})`,
    );

    return item;
  }

  /**
   * Remove item from playlist
   */
  async removeItem(playlistId: string, itemId: string, tenantId: string) {
    // Check playlist exists
    await this.findOne(playlistId, tenantId);

    // Check item exists and belongs to this playlist
    const item = await this.prisma.playlistItem.findFirst({
      where: {
        id: itemId,
        playlistId,
      },
    });

    if (!item) {
      throw new NotFoundException(`Playlist item with ID ${itemId} not found`);
    }

    // Delete item
    await this.prisma.playlistItem.delete({
      where: { id: itemId },
    });

    // Reindex remaining items
    const remainingItems = await this.prisma.playlistItem.findMany({
      where: { playlistId },
      orderBy: { orderIndex: 'asc' },
    });

    // Update order indices sequentially
    for (let i = 0; i < remainingItems.length; i++) {
      if (remainingItems[i].orderIndex !== i) {
        await this.prisma.playlistItem.update({
          where: { id: remainingItems[i].id },
          data: { orderIndex: i },
        });
      }
    }

    this.logger.log(`Item removed from playlist ${playlistId}: ${itemId}`);
  }

  /**
   * Reorder playlist items
   */
  async reorderItems(
    playlistId: string,
    dto: ReorderPlaylistItemsDto,
    tenantId: string,
  ) {
    // Check playlist exists
    await this.findOne(playlistId, tenantId);

    // Verify all items belong to this playlist
    const items = await this.prisma.playlistItem.findMany({
      where: {
        playlistId,
        id: { in: dto.itemIds },
      },
    });

    if (items.length !== dto.itemIds.length) {
      throw new BadRequestException(
        'One or more item IDs do not belong to this playlist',
      );
    }

    // Update order indices based on array position
    for (let i = 0; i < dto.itemIds.length; i++) {
      await this.prisma.playlistItem.update({
        where: { id: dto.itemIds[i] },
        data: { orderIndex: i },
      });
    }

    this.logger.log(`Playlist items reordered: ${playlistId}`);

    // Return updated playlist
    return this.findOne(playlistId, tenantId);
  }
}
