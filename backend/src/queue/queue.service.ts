import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * TASK-1-17: Legacy Queue Service (Adapted to New Schema)
 * 
 * Maintains backward compatibility with operator panel
 * Maps clientId to tenantId (DEFAULT tenant for MVP)
 * 
 * @author AI Assistant
 * @date 2024-11-19
 */

@Injectable()
export class QueueService {
  constructor(private prisma: PrismaService) {}

  /**
   * Update queue slot (upsert)
   * Maps clientId to DEFAULT tenant for MVP
   * Legacy operator panel doesn't know about tenants
   */
  async updateQueueSlot(
    clientId: string,
    slotNumber: number,
    loketName: string,
    currentNumber: string,
  ) {
    // For MVP: all legacy clients belong to DEFAULT tenant
    const tenantId = 'DEFAULT';

    // Check if slot exists
    const existing = await this.prisma.queueSlot.findUnique({
      where: {
        clientId_slotNumber: {
          clientId,
          slotNumber,
        },
      },
    });

    if (existing) {
      // Update existing slot
      return this.prisma.queueSlot.update({
        where: {
          clientId_slotNumber: {
            clientId,
            slotNumber,
          },
        },
        data: {
          loketName,
          currentNumber,
          updatedAt: new Date(),
        },
      });
    } else {
      // Create new slot
      return this.prisma.queueSlot.create({
        data: {
          tenantId, // Map to DEFAULT tenant
          clientId,
          slotNumber,
          loketName,
          currentNumber,
        },
      });
    }
  }

  /**
   * Get all queue slots for a client
   * Used by signage player to display queue
   */
  async getQueueSlots(clientId: string) {
    return this.prisma.queueSlot.findMany({
      where: { clientId },
      orderBy: { slotNumber: 'asc' },
    });
  }
}
