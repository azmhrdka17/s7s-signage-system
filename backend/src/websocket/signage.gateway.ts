import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { Logger } from '@nestjs/common';

/**
 * TASK-1-18: SignageGateway (Dual Mode: Legacy + Modern)
 * TASK-2-13: WebSocket Heartbeat & Event Emission
 * 
 * Supports:
 * 1. Legacy mode: ?clientId=XXX (no auth, for old player)
 * 2. Modern mode (JWT): ?token=JWT (authenticated admin/user)
 * 3. Screen mode: ?screenToken=XXX (SHA-256 token for screen)
 * 
 * Rooms:
 * - Legacy: `legacy:{clientId}` - broadcast to all clients with same clientId
 * - Modern: `tenant:{tenantId}` - broadcast to all screens in tenant
 * - Screen: `screen:{screenId}` - broadcast to specific screen
 * 
 * Events emitted:
 * - `refresh:{clientId}` - legacy event (global broadcast)
 * - `queue:{clientId}` - legacy event (global broadcast)
 * - `content:update` - modern event (room-based)
 * - `queue:call` - modern event (room-based)
 * - `layout:changed` - screen event (layout assigned/updated)
 * 
 * Events received:
 * - `heartbeat` - screen sends every 30s to stay online
 * 
 * @author AI Assistant
 * @date 2026-11-16
 */

@WebSocketGateway({
  cors: {
    origin: '*', // Configure properly in production
    credentials: true,
  },
})
export class SignageGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(SignageGateway.name);

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  /**
   * Handle client connection
   * Determine mode (legacy, modern, or screen) and join appropriate rooms
   */
  async handleConnection(client: Socket) {
    try {
      const clientId = client.handshake.query.clientId as string;
      const token = client.handshake.query.token as string;
      const screenToken = client.handshake.query.screenToken as string;

      // SCREEN MODE: Screen token provided (SHA-256 hashed)
      if (screenToken) {
        try {
          // Verify screen token via hash lookup
          const screen = await this.verifyScreenToken(screenToken);

          if (!screen) {
            this.logger.error(`Invalid screen token: ${client.id}`);
            client.disconnect();
            return;
          }

          // Store in socket data
          client.data.mode = 'screen';
          client.data.screenId = screen.id;
          client.data.tenantId = screen.tenantId;

          // Join rooms
          await client.join(`tenant:${screen.tenantId}`);
          await client.join(`screen:${screen.id}`);

          // Update screen status to online immediately
          await this.updateScreenStatus(screen.id, 'online');

          this.logger.log(
            `✅ [Screen] Connected: ${client.id} (screen: ${screen.id}, tenant: ${screen.tenantId})`,
          );
          return;
        } catch (error) {
          this.logger.error(`Screen token verification failed: ${error.message}`);
          client.disconnect();
          return;
        }
      }

      // LEGACY MODE: clientId provided, no token
      if (clientId && !token) {
        client.data.mode = 'legacy';
        client.data.clientId = clientId;
        client.data.tenantId = 'DEFAULT'; // Legacy clients → DEFAULT tenant

        // Join legacy room
        await client.join(`legacy:${clientId}`);

        this.logger.log(
          `✅ [Legacy] Connected: ${client.id} (clientId: ${clientId})`,
        );
        return;
      }

      // MODERN MODE (ADMIN/USER): JWT token provided
      if (token) {
        try {
          // Verify JWT
          const payload = this.jwtService.verify(token, {
            secret: process.env.JWT_SECRET,
          });

          const tenantId = payload.tenantId || payload.tenant_id;

          if (!tenantId) {
            throw new Error('Invalid token: missing tenantId');
          }

          // Store in socket data
          client.data.mode = 'modern';
          client.data.userId = payload.sub;
          client.data.tenantId = tenantId;

          // Join modern rooms
          await client.join(`tenant:${tenantId}`);

          this.logger.log(
            `✅ [Modern] Connected: ${client.id} (user: ${payload.sub}, tenant: ${tenantId})`,
          );
          return;
        } catch (error) {
          this.logger.error(`JWT verification failed: ${error.message}`);
          client.disconnect();
          return;
        }
      }

      // No clientId, token, or screenToken: reject connection
      this.logger.error(
        `Connection rejected: no auth method provided (${client.id})`,
      );
      client.disconnect();
    } catch (error) {
      this.logger.error(`Connection error: ${error.message}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const mode = client.data.mode;

    // If screen mode, update status to offline
    if (mode === 'screen' && client.data.screenId) {
      await this.updateScreenStatus(client.data.screenId, 'offline');
    }

    const identifier =
      mode === 'legacy'
        ? `clientId: ${client.data.clientId}`
        : mode === 'screen'
          ? `screen: ${client.data.screenId}`
          : `user: ${client.data.userId}`;

    this.logger.log(
      `❌ [${mode || 'Unknown'}] Disconnected: ${client.id} (${identifier})`,
    );
  }

  /**
   * Emit refresh event (LEGACY)
   * Global broadcast to all clients listening to `refresh:{clientId}`
   * Used by legacy player for content updates
   */
  emitRefresh(clientId: string, data: any) {
    // Legacy event: global broadcast (old behavior)
    this.server.emit(`refresh:${clientId}`, data);

    // Also emit to legacy room (for new connections)
    this.server.to(`legacy:${clientId}`).emit('content:update', data);

    console.log(`📡 [Legacy] Emitted refresh:${clientId}`);
  }

  /**
   * Emit queue event (LEGACY)
   * Global broadcast to all clients listening to `queue:{clientId}`
   * Used by legacy player for queue call animation + TTS
   */
  emitQueue(clientId: string, data: any) {
    // Legacy event: global broadcast (old behavior)
    this.server.emit(`queue:${clientId}`, data);

    // Also emit to legacy room (for new connections)
    this.server.to(`legacy:${clientId}`).emit('queue:call', data);

    console.log(`📡 [Legacy] Emitted queue:${clientId}`, data);
  }

  /**
   * Emit content update (MODERN)
   * Room-based broadcast to specific screen or all screens in tenant
   */
  emitContentUpdate(tenantId: string, screenId: string | null, data: any) {
    if (screenId) {
      // Emit to specific screen
      this.server.to(`screen:${screenId}`).emit('content:update', data);
      console.log(`📡 [Modern] Emitted content:update to screen:${screenId}`);
    } else {
      // Emit to all screens in tenant
      this.server.to(`tenant:${tenantId}`).emit('content:update', data);
      console.log(`📡 [Modern] Emitted content:update to tenant:${tenantId}`);
    }
  }

  /**
   * Emit queue call (MODERN)
   * Room-based broadcast for new player
   */
  emitQueueCall(tenantId: string, screenId: string | null, data: any) {
    if (screenId) {
      this.server.to(`screen:${screenId}`).emit('queue:call', data);
      console.log(`📡 [Modern] Emitted queue:call to screen:${screenId}`);
    } else {
      this.server.to(`tenant:${tenantId}`).emit('queue:call', data);
      console.log(`📡 [Modern] Emitted queue:call to tenant:${tenantId}`);
    }
  }

  /**
   * Subscribe to heartbeat (keep-alive)
   * Screen sends heartbeat every 30s to keep connection alive
   * Updates lastSeen timestamp and status
   */
  @SubscribeMessage('heartbeat')
  async handleHeartbeat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    // Only process heartbeat for screen mode
    if (client.data.mode === 'screen' && client.data.screenId) {
      await this.updateScreenHeartbeat(client.data.screenId);

      return {
        event: 'heartbeat',
        data: {
          timestamp: Date.now(),
          status: 'online',
        },
      };
    }

    // For other modes, just return timestamp
    return {
      event: 'heartbeat',
      data: { timestamp: Date.now() },
    };
  }

  /**
   * Verify screen token (SHA-256 hash lookup)
   */
  private async verifyScreenToken(token: string): Promise<any> {
    const { createHash } = await import('crypto');
    const tokenHash = createHash('sha256').update(token).digest('hex');

    const screen = await this.prisma.screen.findUnique({
      where: { tokenHash },
      include: {
        tenant: true,
      },
    });

    return screen;
  }

  /**
   * Update screen status (online/offline)
   */
  private async updateScreenStatus(
    screenId: string,
    status: 'online' | 'offline',
  ): Promise<void> {
    try {
      await this.prisma.screen.update({
        where: { id: screenId },
        data: {
          status,
          lastSeen: new Date(),
        },
      });

      this.logger.log(`Screen ${screenId} status updated: ${status}`);
    } catch (error) {
      this.logger.error(
        `Failed to update screen status: ${screenId} - ${error.message}`,
      );
    }
  }

  /**
   * Update screen heartbeat (called every 30s)
   * Updates lastSeen and ensures status is online
   */
  private async updateScreenHeartbeat(screenId: string): Promise<void> {
    try {
      await this.prisma.screen.update({
        where: { id: screenId },
        data: {
          status: 'online',
          lastSeen: new Date(),
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to update heartbeat: ${screenId} - ${error.message}`,
      );
    }
  }

  /**
   * Emit layout:changed event to screen
   * Called when layout is assigned or updated
   */
  emitLayoutChanged(screenId: string, layoutData: any) {
    this.server.to(`screen:${screenId}`).emit('layout:changed', layoutData);
    this.logger.log(`📡 [Event] layout:changed emitted to screen:${screenId}`);
  }

  /**
   * Emit layout:changed to all screens in tenant
   */
  emitLayoutChangedToTenant(tenantId: string, layoutData: any) {
    this.server.to(`tenant:${tenantId}`).emit('layout:changed', layoutData);
    this.logger.log(
      `📡 [Event] layout:changed emitted to tenant:${tenantId}`,
    );
  }
}
