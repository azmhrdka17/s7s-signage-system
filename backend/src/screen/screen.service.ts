import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PairScreenDto } from './dto';
import { randomBytes, createHash } from 'crypto';

/**
 * ScreenService - Screen Management & Pairing
 *
 * TASK-2-12: Screen Pairing Code Generation
 * TASK-2-13: WebSocket Event Integration
 *
 * Features:
 * - Generate 6-digit alphanumeric pairing codes
 * - 10-minute code expiry
 * - Pair screen with code
 * - Generate screen token (SHA-256)
 * - Multi-tenant isolation
 * - WebSocket event emission (layout:changed)
 *
 * @author AI Assistant
 * @date 2026-11-16
 */
@Injectable()
export class ScreenService {
  private readonly logger = new Logger(ScreenService.name);
  private readonly CODE_LENGTH = 6;
  private readonly CODE_EXPIRY_MINUTES = 10;
  private readonly CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes I, O, 0, 1 for clarity

  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => 'SignageGateway'))
    private gateway: any, // SignageGateway - avoid circular dependency
  ) {}

  /**
   * Generate 6-digit pairing code
   * Uses crypto.randomBytes for secure randomness
   */
  async generatePairingCode(tenantId: string): Promise<{
    code: string;
    expiresAt: Date;
  }> {
    // Generate unique 6-digit code
    let code: string;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      code = this.generateSecureCode();
      attempts++;

      // Check if code already exists and not expired
      const existing = await this.prisma.screenPairingCode.findUnique({
        where: { code },
      });

      if (!existing || existing.expiresAt < new Date()) {
        break; // Code is unique or expired
      }

      if (attempts >= maxAttempts) {
        throw new ConflictException('Unable to generate unique code, try again');
      }
    } while (attempts < maxAttempts);

    // Calculate expiry time
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + this.CODE_EXPIRY_MINUTES);

    // Store code
    const pairingCode = await this.prisma.screenPairingCode.create({
      data: {
        tenantId,
        code,
        expiresAt,
      },
    });

    this.logger.log(
      `Pairing code generated: ${code} for tenant ${tenantId}, expires at ${expiresAt.toISOString()}`,
    );

    return {
      code: pairingCode.code,
      expiresAt: pairingCode.expiresAt,
    };
  }

  /**
   * Pair screen with pairing code
   * Creates screen record and generates permanent token
   */
  async pairScreen(
    dto: PairScreenDto,
  ): Promise<{
    screen: any;
    token: string; // Plaintext token (send once, never stored)
  }> {
    // Find pairing code
    const pairingCode = await this.prisma.screenPairingCode.findUnique({
      where: { code: dto.code.toUpperCase() },
    });

    if (!pairingCode) {
      throw new NotFoundException('Pairing code not found');
    }

    // Check expiry
    if (pairingCode.expiresAt < new Date()) {
      // Delete expired code
      await this.prisma.screenPairingCode.delete({
        where: { id: pairingCode.id },
      });
      throw new BadRequestException('Pairing code has expired');
    }

    // Generate permanent screen token
    const token = this.generateScreenToken();
    const tokenHash = this.hashToken(token);

    // Create screen record
    const screen = await this.prisma.screen.create({
      data: {
        tenantId: pairingCode.tenantId,
        name: dto.name,
        tokenHash,
        status: 'offline', // Will be updated on first heartbeat
      },
      include: {
        tenant: true,
      },
    });

    // Delete used pairing code
    await this.prisma.screenPairingCode.delete({
      where: { id: pairingCode.id },
    });

    this.logger.log(
      `Screen paired: ${screen.id} (${dto.name}) for tenant ${pairingCode.tenantId}`,
    );

    return {
      screen: {
        id: screen.id,
        name: screen.name,
        tenantId: screen.tenantId,
        status: screen.status,
        createdAt: screen.createdAt,
      },
      token, // Send plaintext token ONCE (never stored, only hash)
    };
  }

  /**
   * Create screen manually (without pairing code)
   * For bulk registration or admin setup
   */
  async createScreen(
    tenantId: string,
    dto: { name: string; code?: string; groupName?: string; location?: string },
  ): Promise<any> {
    // Generate permanent screen token
    const token = this.generateScreenToken();
    const tokenHash = this.hashToken(token);

    // Create screen record
    const screen = await this.prisma.screen.create({
      data: {
        tenantId,
        name: dto.name,
        code: dto.code,
        groupName: dto.groupName,
        location: dto.location,
        tokenHash,
        status: 'offline', // Will be updated on first heartbeat
      },
      include: {
        tenant: true,
      },
    });

    this.logger.log(`Screen created manually: ${screen.id} (${dto.name}) for tenant ${tenantId}`);

    return {
      screen: {
        id: screen.id,
        name: screen.name,
        code: screen.code,
        groupName: screen.groupName,
        location: screen.location,
        tenantId: screen.tenantId,
        status: screen.status,
        createdAt: screen.createdAt,
      },
      token, // Send plaintext token ONCE (never stored, only hash)
    };
  }

  /**
   * Update screen metadata
   */
  async updateScreen(
    screenId: string,
    tenantId: string,
    dto: {
      name?: string;
      code?: string;
      groupName?: string;
      location?: string;
      activeLayoutId?: string;
    },
  ): Promise<any> {
    // Verify screen exists
    await this.getScreen(screenId, tenantId);

    // If updating layout, verify it exists and is published
    if (dto.activeLayoutId) {
      const layout = await this.prisma.layout.findFirst({
        where: {
          id: dto.activeLayoutId,
          tenantId,
          status: 'published',
          deletedAt: null,
        },
      });

      if (!layout) {
        throw new NotFoundException(
          `Published layout with ID ${dto.activeLayoutId} not found`,
        );
      }
    }

    // Update screen
    const updatedScreen = await this.prisma.screen.update({
      where: { id: screenId },
      data: dto,
      include: {
        activeLayout: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    });

    this.logger.log(`Screen updated: ${screenId}`);

    // If layout changed, emit WebSocket event
    if (dto.activeLayoutId && this.gateway && this.gateway.emitLayoutChanged) {
      const layout = await this.prisma.layout.findUnique({
        where: { id: dto.activeLayoutId },
        select: {
          id: true,
          name: true,
          layoutSnapshot: true,
        },
      });

      if (layout) {
        this.gateway.emitLayoutChanged(screenId, {
          layoutId: layout.id,
          layoutName: layout.name,
          layoutSnapshot: layout.layoutSnapshot,
          assignedAt: new Date().toISOString(),
        });
      }
    }

    return updatedScreen;
  }

  /**
   * List screens for tenant
   */
  async listScreens(tenantId: string): Promise<any[]> {
    const screens = await this.prisma.screen.findMany({
      where: { tenantId },
      include: {
        activeLayout: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return screens;
  }

  /**
   * Get single screen
   */
  async getScreen(id: string, tenantId: string): Promise<any> {
    const screen = await this.prisma.screen.findFirst({
      where: {
        id,
        tenantId,
      },
      include: {
        activeLayout: {
          select: {
            id: true,
            name: true,
            status: true,
            layoutSnapshot: true,
          },
        },
      },
    });

    if (!screen) {
      throw new NotFoundException(`Screen with ID ${id} not found`);
    }

    return screen;
  }

  /**
   * Assign layout to screen
   */
  async assignLayout(
    screenId: string,
    layoutId: string,
    tenantId: string,
  ): Promise<any> {
    // Verify screen exists
    const screen = await this.getScreen(screenId, tenantId);

    // Verify layout exists and is published
    const layout = await this.prisma.layout.findFirst({
      where: {
        id: layoutId,
        tenantId,
        status: 'published',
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
        },
      },
    });

    if (!layout) {
      throw new NotFoundException(
        `Published layout with ID ${layoutId} not found`,
      );
    }

    // Update screen
    const updatedScreen = await this.prisma.screen.update({
      where: { id: screenId },
      data: {
        activeLayoutId: layoutId,
      },
      include: {
        activeLayout: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    });

    this.logger.log(
      `Layout ${layoutId} assigned to screen ${screenId} (${screen.name})`,
    );

    // Emit WebSocket event 'layout:changed' to this screen
    if (this.gateway && this.gateway.emitLayoutChanged) {
      this.gateway.emitLayoutChanged(screenId, {
        layoutId: layout.id,
        layoutName: layout.name,
        layoutSnapshot: layout.layoutSnapshot,
        assignedAt: new Date().toISOString(),
      });
    }

    return updatedScreen;
  }

  /**
   * Delete screen (unpair)
   */
  async deleteScreen(id: string, tenantId: string): Promise<void> {
    // Verify exists
    await this.getScreen(id, tenantId);

    await this.prisma.screen.delete({
      where: { id },
    });

    this.logger.log(`Screen deleted: ${id}`);
  }

  /**
   * Generate secure 6-digit alphanumeric code
   * Uses crypto.randomBytes for cryptographic randomness
   */
  private generateSecureCode(): string {
    const bytes = randomBytes(this.CODE_LENGTH);
    let code = '';

    for (let i = 0; i < this.CODE_LENGTH; i++) {
      const index = bytes[i] % this.CHARSET.length;
      code += this.CHARSET[index];
    }

    return code;
  }

  /**
   * Generate screen token (32 bytes hex = 64 chars)
   * This is the plaintext token sent to screen once
   */
  private generateScreenToken(): string {
    return randomBytes(32).toString('hex');
  }

  /**
   * Hash token with SHA-256
   * Stored in database for verification
   */
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Verify screen token (for authentication)
   * Used by screen endpoints to authenticate
   */
  async verifyScreenToken(token: string): Promise<any> {
    const tokenHash = this.hashToken(token);

    const screen = await this.prisma.screen.findUnique({
      where: { tokenHash },
      include: {
        tenant: true,
        activeLayout: {
          select: {
            id: true,
            name: true,
            status: true,
            layoutSnapshot: true,
          },
        },
      },
    });

    if (!screen) {
      throw new NotFoundException('Invalid screen token');
    }

    return screen;
  }

  /**
   * Update screen heartbeat (online status)
   * Called by WebSocket heartbeat handler (TASK-2-13)
   */
  async updateHeartbeat(screenId: string): Promise<void> {
    await this.prisma.screen.update({
      where: { id: screenId },
      data: {
        status: 'online',
        lastSeen: new Date(),
      },
    });
  }

  /**
   * Get screen by signage code (PUBLIC endpoint for player)
   * Returns screen with active layout and zones (including playlist items and media)
   */
  async getScreenByCode(signageCode: string): Promise<any> {
    const screen = await this.prisma.screen.findFirst({
      where: {
        code: signageCode,
      },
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
              orderBy: {
                zIndex: 'asc',
              },
            },
          },
        },
      },
    });

    if (!screen) {
      throw new NotFoundException(`Screen with code ${signageCode} not found`);
    }

    // Format response for player
    return {
      id: screen.id,
      signageCode: screen.code,
      name: screen.name,
      location: screen.location,
      description: screen.groupName,
      isOnline: screen.status === 'online',
      activeLayoutId: screen.activeLayoutId,
      activeLayout: screen.activeLayout
        ? {
            id: screen.activeLayout.id,
            name: screen.activeLayout.name,
            status: screen.activeLayout.status,
            zones: screen.activeLayout.zones.map((zone) => ({
              id: zone.id,
              name: zone.name,
              x: zone.x, // already in percentage 0-100
              y: zone.y,
              width: zone.width,
              height: zone.height,
              zIndex: zone.zIndex,
              shape: zone.shape,
              borderRadius: zone.borderRadius,
              widgetType: zone.widgetType,
              widgetConfig: zone.widgetConfig,
              playlistId: zone.playlistId,
              playlist: zone.playlist
                ? {
                    id: zone.playlist.id,
                    name: zone.playlist.name,
                    items: zone.playlist.items.map((item) => ({
                      id: item.id,
                      order: item.orderIndex,
                      duration: item.duration,
                      media: {
                        id: item.mediaAsset.id,
                        name: item.mediaAsset.name,
                        url: item.mediaAsset.url,
                        type: item.mediaAsset.mediaType.mimeType,
                        duration: item.mediaAsset.duration,
                      },
                    })),
                  }
                : null,
            })),
          }
        : null,
    };
  }
}
