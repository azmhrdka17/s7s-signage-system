import { Injectable, Logger } from '@nestjs/common';
import { IStorageService } from './storage.interface';
import * as fs from 'fs/promises';
import * as path from 'path';
import { existsSync } from 'fs';
import { v4 as uuidv4 } from 'uuid';

/**
 * Local File Storage Service
 * 
 * Stores files in ./uploads/{tenantId}/{uuid}-{filename}
 * TASK-2-02: Local storage implementation
 * 
 * Production: Can use Railway persistent volumes or switch to S3
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Injectable()
export class LocalStorageService implements IStorageService {
  private readonly logger = new Logger(LocalStorageService.name);
  private readonly uploadDir: string;

  constructor() {
    // Default to ./uploads, can be overridden via env var
    this.uploadDir = process.env.STORAGE_LOCAL_PATH || './uploads';
    this.ensureUploadDir();
  }

  /**
   * Ensure upload directory exists
   */
  private async ensureUploadDir() {
    try {
      if (!existsSync(this.uploadDir)) {
        await fs.mkdir(this.uploadDir, { recursive: true });
        this.logger.log(`Created upload directory: ${this.uploadDir}`);
      }
    } catch (error) {
      this.logger.error(`Failed to create upload directory: ${error.message}`);
      throw error;
    }
  }

  /**
   * Ensure tenant directory exists
   */
  private async ensureTenantDir(tenantId: string): Promise<string> {
    const tenantDir = path.join(this.uploadDir, tenantId);
    if (!existsSync(tenantDir)) {
      await fs.mkdir(tenantDir, { recursive: true });
      this.logger.log(`Created tenant directory: ${tenantDir}`);
    }
    return tenantDir;
  }

  /**
   * Generate safe filename with UUID prefix
   */
  private generateFilename(originalFilename: string): string {
    // Extract extension
    const ext = path.extname(originalFilename);
    const basename = path.basename(originalFilename, ext);
    
    // Sanitize filename: remove special chars except dots and dashes
    const safeName = basename.replace(/[^a-zA-Z0-9.-]/g, '_');
    
    // Add UUID prefix to prevent collisions
    return `${uuidv4()}-${safeName}${ext}`;
  }

  /**
   * Upload file to local storage
   */
  async upload(
    file: Buffer,
    filename: string,
    tenantId: string,
    mimetype: string,
  ): Promise<string> {
    try {
      // Ensure tenant directory exists
      const tenantDir = await this.ensureTenantDir(tenantId);

      // Generate safe filename
      const safeFilename = this.generateFilename(filename);

      // Full path: uploads/{tenantId}/{uuid-filename}
      const filePath = path.join(tenantDir, safeFilename);

      // Write file
      await fs.writeFile(filePath, file);

      // Storage key: uploads/{tenantId}/{uuid-filename}
      const storageKey = `uploads/${tenantId}/${safeFilename}`;

      this.logger.log(
        `File uploaded: ${storageKey} (${file.length} bytes, ${mimetype})`,
      );

      return storageKey;
    } catch (error) {
      this.logger.error(`Upload failed: ${error.message}`);
      throw new Error(`Failed to upload file: ${error.message}`);
    }
  }

  /**
   * Delete file from local storage
   */
  async delete(storageKey: string): Promise<boolean> {
    try {
      const filePath = path.join(process.cwd(), storageKey);

      if (!existsSync(filePath)) {
        this.logger.warn(`File not found for deletion: ${storageKey}`);
        return false;
      }

      await fs.unlink(filePath);
      this.logger.log(`File deleted: ${storageKey}`);
      return true;
    } catch (error) {
      this.logger.error(`Delete failed: ${error.message}`);
      return false;
    }
  }

  /**
   * Check if file exists
   */
  async exists(storageKey: string): Promise<boolean> {
    const filePath = path.join(process.cwd(), storageKey);
    return existsSync(filePath);
  }

  /**
   * Get file size in bytes
   */
  async getSize(storageKey: string): Promise<number> {
    try {
      const filePath = path.join(process.cwd(), storageKey);
      const stats = await fs.stat(filePath);
      return stats.size;
    } catch (error) {
      this.logger.error(`Failed to get file size: ${error.message}`);
      return 0;
    }
  }

  /**
   * Get URL for file (relative path for local storage)
   * In production with S3, this would return full HTTPS URL
   */
  getUrl(storageKey: string): string {
    // For local storage, return relative path
    // Frontend will prepend API base URL
    return `/${storageKey}`;
  }
}
