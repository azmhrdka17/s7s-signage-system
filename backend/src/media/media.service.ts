import { Injectable, Inject, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { IStorageService, STORAGE_SERVICE } from '../storage/storage.interface';
import { UploadMediaDto } from './dto/upload-media.dto';
import { QueryMediaDto } from './dto/query-media.dto';

/**
 * MediaService - Complete Implementation
 * 
 * TASK-2-03: MediaAsset CRUD with file upload
 * Replaces stubbed version from TASK-1-23
 * 
 * Features:
 * - File upload with storage abstraction
 * - Multi-tenant isolation
 * - Media type validation
 * - Pagination & search
 * - Soft delete support
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  // Allowed MIME types
  private readonly ALLOWED_TYPES = {
    image: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
    video: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'],
  };

  // Max file size: 50MB
  private readonly MAX_FILE_SIZE = 50 * 1024 * 1024;

  constructor(
    private prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private storage: IStorageService,
  ) {}

  /**
   * Upload media file
   */
  async upload(
    file: any, // Express.Multer.File
    dto: UploadMediaDto,
    tenantId: string,
    userId: string,
  ) {
    // Validate file exists
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    // Validate file size
    if (file.size > this.MAX_FILE_SIZE) {
      throw new BadRequestException(
        `File too large. Maximum size: ${this.MAX_FILE_SIZE / 1024 / 1024}MB`,
      );
    }

    // Detect media type from MIME type
    const mediaType = await this.detectMediaType(file.mimetype, tenantId);

    // Validate MIME type
    this.validateMimeType(file.mimetype, mediaType.name);

    // Upload file to storage
    const storageKey = await this.storage.upload(
      file.buffer,
      file.originalname,
      tenantId,
      file.mimetype,
    );

    // Get file URL
    const url = this.storage.getUrl(storageKey);

    // Create database record
    const mediaAsset = await this.prisma.mediaAsset.create({
      data: {
        tenantId,
        mediaTypeId: mediaType.id,
        title: dto.title || file.originalname,
        filename: file.originalname,
        storageKey,
        url,
        mimetype: file.mimetype,
        sizeBytes: file.size,
        description: dto.description,
        tags: dto.tags,
        uploadedBy: userId,
      },
      include: {
        mediaType: true,
      },
    });

    this.logger.log(
      `Media uploaded: ${mediaAsset.id} (${file.originalname}, ${file.size} bytes)`,
    );

    return mediaAsset;
  }

  /**
   * List media assets with pagination
   */
  async list(tenantId: string, query: QueryMediaDto) {
    const { page = 1, limit = 20, search, mediaTypeId, tags } = query;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      tenantId,
      deletedAt: null, // Exclude soft-deleted (Prisma middleware handles this)
    };

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { filename: { contains: search } },
        { description: { contains: search } },
      ];
    }

    if (mediaTypeId) {
      where.mediaTypeId = mediaTypeId;
    }

    if (tags) {
      // Simple tag filter (contains any of the tags)
      where.tags = { contains: tags };
    }

    // Get total count
    const total = await this.prisma.mediaAsset.count({ where });

    // Get paginated results
    const data = await this.prisma.mediaAsset.findMany({
      where,
      include: {
        mediaType: true,
      },
      orderBy: {
        createdAt: 'desc',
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
   * Get single media asset
   */
  async findOne(id: string, tenantId: string) {
    const media = await this.prisma.mediaAsset.findFirst({
      where: {
        id,
        tenantId,
        deletedAt: null,
      },
      include: {
        mediaType: true,
      },
    });

    if (!media) {
      throw new NotFoundException(`Media asset not found: ${id}`);
    }

    return media;
  }

  /**
   * Delete media asset (soft delete + remove file)
   */
  async delete(id: string, tenantId: string, userId: string) {
    // Find media
    const media = await this.findOne(id, tenantId);

    // Soft delete in database
    await this.prisma.mediaAsset.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    // Delete physical file
    const deleted = await this.storage.delete(media.storageKey);

    if (!deleted) {
      this.logger.warn(`Failed to delete physical file: ${media.storageKey}`);
    }

    this.logger.log(`Media deleted: ${id} by user ${userId}`);

    return {
      message: 'Media deleted successfully',
      id,
    };
  }

  /**
   * Get all media types
   */
  async getMediaTypes() {
    return this.prisma.mediaType.findMany({
      orderBy: {
        name: 'asc',
      },
    });
  }

  /**
   * Detect media type from MIME type
   */
  private async detectMediaType(mimetype: string, tenantId: string) {
    // Map MIME type to media type name
    let typeName: string;

    if (mimetype.startsWith('image/')) {
      typeName = 'image';
    } else if (mimetype.startsWith('video/')) {
      typeName = 'video';
    } else {
      throw new BadRequestException(
        `Unsupported file type: ${mimetype}. Only images and videos are allowed.`,
      );
    }

    // Get media type from database
    const mediaType = await this.prisma.mediaType.findFirst({
      where: {
        name: typeName,
      },
    });

    if (!mediaType) {
      throw new BadRequestException(`Media type not found: ${typeName}`);
    }

    return mediaType;
  }

  /**
   * Validate MIME type against allowed types
   */
  private validateMimeType(mimetype: string, mediaTypeName: string) {
    const allowed =
      this.ALLOWED_TYPES[mediaTypeName as keyof typeof this.ALLOWED_TYPES];

    if (!allowed || !allowed.includes(mimetype)) {
      throw new BadRequestException(
        `File type ${mimetype} not allowed for ${mediaTypeName}. Allowed: ${allowed?.join(', ')}`,
      );
    }
  }
}
