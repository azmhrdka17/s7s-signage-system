/**
 * Storage Service Interface
 * 
 * Abstraction for file storage (local, S3, etc.)
 * TASK-2-02: Local storage implementation
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */

export interface IStorageService {
  /**
   * Upload a file to storage
   * @param file - File buffer
   * @param filename - Original filename
   * @param tenantId - Tenant ID for isolation
   * @param mimetype - File MIME type
   * @returns Storage key (path to file)
   */
  upload(
    file: Buffer,
    filename: string,
    tenantId: string,
    mimetype: string,
  ): Promise<string>;

  /**
   * Delete a file from storage
   * @param storageKey - Storage key returned from upload
   * @returns True if deleted successfully
   */
  delete(storageKey: string): Promise<boolean>;

  /**
   * Check if file exists
   * @param storageKey - Storage key
   * @returns True if file exists
   */
  exists(storageKey: string): Promise<boolean>;

  /**
   * Get file size in bytes
   * @param storageKey - Storage key
   * @returns File size in bytes
   */
  getSize(storageKey: string): Promise<number>;

  /**
   * Get public URL for file (if applicable)
   * @param storageKey - Storage key
   * @returns Public URL or relative path
   */
  getUrl(storageKey: string): string;
}

export const STORAGE_SERVICE = 'STORAGE_SERVICE';
