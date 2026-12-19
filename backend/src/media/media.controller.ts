import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  UseInterceptors,
  UploadedFile,
  Body,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MediaService } from './media.service';
import { UploadMediaDto } from './dto/upload-media.dto';
import { QueryMediaDto } from './dto/query-media.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

/**
 * MediaController - Complete Implementation
 * 
 * TASK-2-03: MediaAsset CRUD with file upload
 * Replaces stubbed version from TASK-1-23
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Controller('api/v1/media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  /**
   * Upload media file
   * 
   * @permission media:upload
   */
  @Post('upload')
  @RequirePermissions('media:upload')
  @UseInterceptors(FileInterceptor('file'))
  async upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 50 * 1024 * 1024 }), // 50MB
          new FileTypeValidator({
            fileType: /(jpg|jpeg|png|gif|webp|mp4|webm|ogg|mov)$/,
          }),
        ],
      }),
    )
    file: any, // Express.Multer.File
    @Body() dto: UploadMediaDto,
    @CurrentUser() user: any,
  ) {
    return this.mediaService.upload(file, dto, user.tenantId, user.sub);
  }

  /**
   * List media assets
   * 
   * @permission media:read
   */
  @Get()
  @RequirePermissions('media:read')
  async list(@Query() query: QueryMediaDto, @CurrentUser() user: any) {
    return this.mediaService.list(user.tenantId, query);
  }

  /**
   * Get single media asset
   * 
   * @permission media:read
   */
  @Get(':id')
  @RequirePermissions('media:read')
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.mediaService.findOne(id, user.tenantId);
  }

  /**
   * Delete media asset
   * 
   * @permission media:delete
   */
  @Delete(':id')
  @RequirePermissions('media:delete')
  async delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.mediaService.delete(id, user.tenantId, user.sub);
  }

  /**
   * Get all media types
   * 
   * @permission media:read
   */
  @Get('types/all')
  @RequirePermissions('media:read')
  async getMediaTypes() {
    return this.mediaService.getMediaTypes();
  }
}
