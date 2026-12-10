import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { IdentifyScreenDto } from './dto';
import { createHash } from 'crypto';

/**
 * PlayerService - Player API for Screens
 *
 * TASK-2-16: Player Identification & Layout Retrieval
 *
 * Features:
 * - Identify screen via token (SHA-256 verification)
 * - Get active layout snapshot
 * - Multi-tenant isolation
 * - Public endpoints (no JWT, uses screen token)
 *
 * @author AI Assistant
 * @date 2026-11-16
 */
@Injectable()
export class PlayerService {
  private readonly logger = new Logger(PlayerService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Identify screen by token
   * Returns screen info and configuration
   */
  async identify(dto: IdentifyScreenDto): Promise<any> {
    // Hash token with SHA-256
    const tokenHash = createHash('sha256').update(dto.token).digest('hex');

    // Find screen by token hash
    const screen = await this.prisma.screen.findUnique({
      where: { tokenHash },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            defaultLocale: true,
            timezone: true,
          },
        },
        activeLayout: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    });

    if (!screen) {
      throw new UnauthorizedException('Invalid screen token');
    }

    this.logger.log(
      `Screen identified: ${screen.id} (${screen.name}) - Tenant: ${screen.tenant.name}`,
    );

    return {
      screenId: screen.id,
      screenName: screen.name,
      tenantId: screen.tenantId,
      tenantName: screen.tenant.name,
      status: screen.status,
      activeLayout: screen.activeLayout
        ? {
            id: screen.activeLayout.id,
            name: screen.activeLayout.name,
            status: screen.activeLayout.status,
          }
        : null,
      config: {
        locale: screen.tenant.defaultLocale,
        timezone: screen.tenant.timezone,
        websocketUrl: process.env.WEBSOCKET_URL || 'ws://localhost:3001',
      },
    };
  }

  /**
   * Get active layout snapshot for screen
   * Returns layout snapshot with zones, playlists, and media
   */
  async getLayout(token: string): Promise<any> {
    // Hash token with SHA-256
    const tokenHash = createHash('sha256').update(token).digest('hex');

    // Find screen with active layout
    const screen = await this.prisma.screen.findUnique({
      where: { tokenHash },
      include: {
        activeLayout: {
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
            },
          },
        },
      },
    });

    if (!screen) {
      throw new UnauthorizedException('Invalid screen token');
    }

    if (!screen.activeLayout) {
      throw new NotFoundException('No layout assigned to this screen');
    }

    // Check if layout is published
    if (screen.activeLayout.status !== 'published') {
      throw new NotFoundException('Layout is not published');
    }

    this.logger.log(
      `Layout retrieved for screen ${screen.id}: ${screen.activeLayout.name}`,
    );

    // Return layout snapshot
    return {
      layoutId: screen.activeLayout.id,
      layoutName: screen.activeLayout.name,
      status: screen.activeLayout.status,
      resolution: {
        width: screen.activeLayout.resolutionWidth,
        height: screen.activeLayout.resolutionHeight,
      },
      orientation: screen.activeLayout.orientation,
      snapshot: screen.activeLayout.layoutSnapshot,
      zones: screen.activeLayout.zones.map((zone) => ({
        id: zone.id,
        name: zone.name,
        position: {
          x: zone.x,
          y: zone.y,
          width: zone.width,
          height: zone.height,
          zIndex: zone.zIndex,
        },
        zoneConfig: zone.zoneConfig,
        widgetType: zone.widgetType,
        widgetConfig: zone.widgetConfig,
        playlist: zone.playlist
          ? {
              id: zone.playlist.id,
              name: zone.playlist.name,
              items: zone.playlist.items.map((item) => ({
                id: item.id,
                orderIndex: item.orderIndex,
                durationSec: item.durationSec,
                mediaAsset: {
                  id: item.mediaAsset.id,
                  title: item.mediaAsset.title,
                  mediaType: item.mediaAsset.mediaType.name,
                  url: `/api/v1/player/media/${item.mediaAsset.id}`, // Stable path for player
                  mimetype: item.mediaAsset.mimetype,
                  durationSec: item.mediaAsset.durationSec,
                },
              })),
            }
          : null,
      })),
    };
  }

  /**
   * Get media file info for streaming
   * Returns file path and metadata
   */
  async getMediaInfo(mediaId: string, token: string): Promise<any> {
    // Hash token with SHA-256
    const tokenHash = createHash('sha256').update(token).digest('hex');

    // Verify screen exists
    const screen = await this.prisma.screen.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        tenantId: true,
      },
    });

    if (!screen) {
      throw new UnauthorizedException('Invalid screen token');
    }

    // Get media asset (must belong to same tenant)
    const media = await this.prisma.mediaAsset.findFirst({
      where: {
        id: mediaId,
        tenantId: screen.tenantId,
        deletedAt: null,
      },
      include: {
        mediaType: true,
      },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    this.logger.log(
      `Media info retrieved for screen ${screen.id}: ${media.title}`,
    );

    return {
      id: media.id,
      title: media.title,
      filename: media.filename,
      storageKey: media.storageKey,
      mimetype: media.mimetype,
      sizeBytes: media.sizeBytes,
      durationSec: media.durationSec,
      mediaType: media.mediaType.name,
    };
  }
}
