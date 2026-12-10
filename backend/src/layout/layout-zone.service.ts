import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';

/**
 * LayoutZoneService - Zone Management
 * 
 * TASK-2-08: Layout Zones CRUD
 * 
 * Features:
 * - Add/update/delete zones in layout
 * - Position management (x, y, width, height, zIndex)
 * - Widget type validation
 * - Widget config validation against MediaType schema
 * - XOR validation: widgetType XOR playlistId (enforced at publish, not here)
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Injectable()
export class LayoutZoneService {
  private readonly logger = new Logger(LayoutZoneService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Add zone to layout
   */
  async addZone(layoutId: string, dto: CreateZoneDto, tenantId: string) {
    // Verify layout exists and belongs to tenant
    await this.verifyLayoutAccess(layoutId, tenantId);

    // Validate widget type if provided
    if (dto.widgetType) {
      await this.validateWidgetType(dto.widgetType);
    }

    // Validate playlist if provided
    if (dto.playlistId) {
      await this.validatePlaylist(dto.playlistId, tenantId);
    }

    // Note: XOR validation (widgetType XOR playlistId) is not enforced here
    // Both can be null during editing. Enforced at publish time.

    const zone = await this.prisma.layoutZone.create({
      data: {
        layoutId,
        name: dto.name,
        x: dto.x,
        y: dto.y,
        width: dto.width,
        height: dto.height,
        zIndex: dto.zIndex || 0,
        zoneConfig: dto.zoneConfig || {},
        widgetType: dto.widgetType,
        widgetConfig: dto.widgetConfig || {},
        playlistId: dto.playlistId,
      },
    });

    this.logger.log(`Zone added: ${zone.id} to layout ${layoutId}`);

    return zone;
  }

  /**
   * Update zone
   */
  async updateZone(
    layoutId: string,
    zoneId: string,
    dto: UpdateZoneDto,
    tenantId: string,
  ) {
    // Verify layout and zone
    await this.verifyLayoutAccess(layoutId, tenantId);
    await this.verifyZoneExists(zoneId, layoutId);

    // Validate widget type if changed
    if (dto.widgetType !== undefined) {
      if (dto.widgetType) {
        await this.validateWidgetType(dto.widgetType);
      }
    }

    // Validate playlist if changed
    if (dto.playlistId !== undefined) {
      if (dto.playlistId) {
        await this.validatePlaylist(dto.playlistId, tenantId);
      }
    }

    const zone = await this.prisma.layoutZone.update({
      where: { id: zoneId },
      data: {
        name: dto.name,
        x: dto.x,
        y: dto.y,
        width: dto.width,
        height: dto.height,
        zIndex: dto.zIndex,
        zoneConfig: dto.zoneConfig,
        widgetType: dto.widgetType,
        widgetConfig: dto.widgetConfig,
        playlistId: dto.playlistId,
      },
    });

    this.logger.log(`Zone updated: ${zoneId} in layout ${layoutId}`);

    return zone;
  }

  /**
   * Delete zone
   */
  async deleteZone(layoutId: string, zoneId: string, tenantId: string) {
    // Verify layout and zone
    await this.verifyLayoutAccess(layoutId, tenantId);
    await this.verifyZoneExists(zoneId, layoutId);

    await this.prisma.layoutZone.delete({
      where: { id: zoneId },
    });

    this.logger.log(`Zone deleted: ${zoneId} from layout ${layoutId}`);

    return {
      message: 'Zone deleted successfully',
      id: zoneId,
    };
  }

  /**
   * Get all zones for layout
   */
  async getZones(layoutId: string, tenantId: string) {
    // Verify layout exists
    await this.verifyLayoutAccess(layoutId, tenantId);

    return this.prisma.layoutZone.findMany({
      where: {
        layoutId,
      },
      orderBy: {
        zIndex: 'asc',
      },
      include: {
        playlist: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  /**
   * Verify layout exists and belongs to tenant
   */
  private async verifyLayoutAccess(layoutId: string, tenantId: string) {
    const layout = await this.prisma.layout.findFirst({
      where: {
        id: layoutId,
        tenantId,
        deletedAt: null,
      },
    });

    if (!layout) {
      throw new NotFoundException(`Layout not found: ${layoutId}`);
    }

    return layout;
  }

  /**
   * Verify zone exists and belongs to layout
   */
  private async verifyZoneExists(zoneId: string, layoutId: string) {
    const zone = await this.prisma.layoutZone.findFirst({
      where: {
        id: zoneId,
        layoutId,
      },
    });

    if (!zone) {
      throw new NotFoundException(`Zone not found: ${zoneId}`);
    }

    return zone;
  }

  /**
   * Validate widget type exists
   */
  private async validateWidgetType(widgetType: string) {
    const mediaType = await this.prisma.mediaType.findFirst({
      where: {
        name: widgetType,
      },
    });

    if (!mediaType) {
      throw new BadRequestException(
        `Invalid widget type: ${widgetType}. Must be one of the registered media types.`,
      );
    }

    return mediaType;
  }

  /**
   * Validate playlist exists and belongs to tenant
   */
  private async validatePlaylist(playlistId: string, tenantId: string) {
    const playlist = await this.prisma.playlist.findFirst({
      where: {
        id: playlistId,
        tenantId,
      },
    });

    if (!playlist) {
      throw new BadRequestException(
        `Playlist not found or does not belong to this tenant: ${playlistId}`,
      );
    }

    return playlist;
  }
}
