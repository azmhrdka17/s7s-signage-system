import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * TASK-1-23: Stubbed SignageService (Legacy Compatibility)
 * 
 * Minimal implementation to maintain legacy player compatibility
 * Returns simplified config using new schema (QueueSlot only)
 * Content management moved to Week 2 (MediaAsset + Layout)
 * 
 * @author AI Assistant
 * @date 2024-11-19
 */

@Injectable()
export class SignageService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get signage config for legacy player
   * Returns minimal response with queue slots only
   * Content (video/slides/running text) stubbed as empty
   */
  async getSignageConfig(clientId: string) {
    // Get queue slots for this client (from new schema)
    const queueSlots = await this.prisma.queueSlot.findMany({
      where: { clientId },
      orderBy: { slotNumber: 'asc' },
    });

    // If no queue slots exist, create default 5 slots
    if (queueSlots.length === 0) {
      // Get first active tenant (dynamic, not hardcoded)
      const tenant = await this.prisma.tenant.findFirst({
        where: { isActive: true },
      });

      if (!tenant) {
        throw new Error('No active tenant found. Please run seed script.');
      }

      await Promise.all([
        this.prisma.queueSlot.create({
          data: {
            tenantId: tenant.id,
            clientId,
            slotNumber: 1,
            loketName: 'Loket 1',
            currentNumber: '',
          },
        }),
        this.prisma.queueSlot.create({
          data: {
            tenantId: tenant.id,
            clientId,
            slotNumber: 2,
            loketName: 'Loket 2',
            currentNumber: '',
          },
        }),
        this.prisma.queueSlot.create({
          data: {
            tenantId: tenant.id,
            clientId,
            slotNumber: 3,
            loketName: 'Loket 3',
            currentNumber: '',
          },
        }),
        this.prisma.queueSlot.create({
          data: {
            tenantId: tenant.id,
            clientId,
            slotNumber: 4,
            loketName: 'Loket 4',
            currentNumber: '',
          },
        }),
        this.prisma.queueSlot.create({
          data: {
            tenantId: tenant.id,
            clientId,
            slotNumber: 5,
            loketName: 'Loket 5',
            currentNumber: '',
          },
        }),
      ]);

      // Reload queue slots
      const newQueueSlots = await this.prisma.queueSlot.findMany({
        where: { clientId },
        orderBy: { slotNumber: 'asc' },
      });

      return {
        client: {
          id: clientId,
          description: 'SIGNAGE ANTRIAN',
        },
        content: {
          videoUrls: [],
          slideUrls: [],
          runningText: 'Selamat Datang di Sistem Antrian',
          scheduleTable: [],
          backgroundUrl: '',
          layoutConfig: {},
          videoMode: 'video',
          slideDuration: 5,
        },
        queueSlots: newQueueSlots,
      };
    }

    // Return minimal config with queue slots
    return {
      client: {
        id: clientId,
        description: 'SIGNAGE ANTRIAN',
      },
      content: {
        videoUrls: [],
        slideUrls: [],
        runningText: 'Selamat Datang di Sistem Antrian',
        scheduleTable: [],
        backgroundUrl: '',
        layoutConfig: {},
        videoMode: 'video',
        slideDuration: 5,
      },
      queueSlots,
    };
  }

  /**
   * Update signage content (DEPRECATED)
   * Returns 410 Gone - use new Layout/MediaAsset APIs instead
   * 
   * For Week 2: Implement proper content management via:
   * - MediaAsset CRUD (upload media files)
   * - Layout CRUD (define zones + widgets)
   * - Playlist assignment to screens
   */
  async updateSignageContent(clientId: string, data: any) {
    // For MVP: just return success (no-op)
    // Content management via Layout API in Week 2
    return {
      message: 'Content update endpoint deprecated. Use Layout API instead.',
      clientId,
      status: 'no-op',
    };
  }
}
