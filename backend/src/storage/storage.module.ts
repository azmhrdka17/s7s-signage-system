import { Module, Global } from '@nestjs/common';
import { LocalStorageService } from './local-storage.service';
import { STORAGE_SERVICE } from './storage.interface';

/**
 * Storage Module
 * 
 * Provides file storage abstraction
 * Global module - available to all modules without import
 * 
 * TASK-2-02: Local storage implementation
 * Future: Can add S3StorageService via factory pattern
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Global()
@Module({
  providers: [
    {
      provide: STORAGE_SERVICE,
      useClass: LocalStorageService,
    },
  ],
  exports: [STORAGE_SERVICE],
})
export class StorageModule {}
