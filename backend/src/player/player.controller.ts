import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  Param,
  Res,
  StreamableFile,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Response } from 'express';
import { PlayerService } from './player.service';
import { Public } from '../auth/decorators/public.decorator';
import { IdentifyScreenDto } from './dto';
import { createReadStream } from 'fs';
import { stat } from 'fs/promises';
import { join } from 'path';

/**
 * PlayerController - Public API for Player Screens
 *
 * TASK-2-16: Player API
 *
 * All endpoints are PUBLIC (no JWT required)
 * Authentication via screen token in header or body
 *
 * Endpoints:
 * - POST /player/identify - Identify screen and get config
 * - GET /player/layout - Get active layout snapshot
 * - GET /player/media/:id - Stream media file
 *
 * @author AI Assistant
 * @date 2026-11-16
 */
@Controller('api/v1/player')
@Public()
export class PlayerController {
  constructor(private readonly playerService: PlayerService) {}

  /**
   * Identify screen by token
   * Returns screen info and configuration
   */
  @Post('identify')
  async identify(@Body() dto: IdentifyScreenDto) {
    return this.playerService.identify(dto);
  }

  /**
   * Get active layout for screen
   * Token in Authorization header: "Bearer {screenToken}"
   */
  @Get('layout')
  async getLayout(@Headers('authorization') authHeader: string) {
    const token = this.extractToken(authHeader);
    return this.playerService.getLayout(token);
  }

  /**
   * Stream media file
   * Token in Authorization header: "Bearer {screenToken}"
   * Supports range requests for video streaming
   */
  @Get('media/:id')
  async streamMedia(
    @Param('id') id: string,
    @Headers('authorization') authHeader: string,
    @Headers('range') range: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const token = this.extractToken(authHeader);

    // Get media info (verifies token and tenant access)
    const media = await this.playerService.getMediaInfo(id, token);

    // Construct file path
    const filePath = join(process.cwd(), media.storageKey);

    // Check if file exists
    try {
      const stats = await stat(filePath);

      // Set content type
      res.setHeader('Content-Type', media.mimetype);
      res.setHeader('Accept-Ranges', 'bytes');

      // Handle range requests (for video streaming)
      if (range) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
        const chunkSize = end - start + 1;

        res.status(206); // Partial Content
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stats.size}`);
        res.setHeader('Content-Length', chunkSize);

        const stream = createReadStream(filePath, { start, end });
        return new StreamableFile(stream);
      } else {
        // Full file
        res.setHeader('Content-Length', stats.size);
        const stream = createReadStream(filePath);
        return new StreamableFile(stream);
      }
    } catch (error) {
      throw new NotFoundException('Media file not found on disk');
    }
  }

  /**
   * Extract token from Authorization header
   */
  private extractToken(authHeader: string): string {
    if (!authHeader) {
      throw new UnauthorizedException('Authorization header missing');
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      throw new UnauthorizedException('Invalid authorization format');
    }

    return parts[1];
  }
}
