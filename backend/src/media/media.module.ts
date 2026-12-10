import { Module } from '@nestjs/common';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';
import { StorageModule } from '../storage/storage.module';

/**
 * MediaModule - Complete Implementation
 * 
 * TASK-2-03: MediaAsset CRUD with file upload
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Module({
  imports: [StorageModule],
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
