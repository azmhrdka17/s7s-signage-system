import { IsString, IsOptional, IsEnum } from 'class-validator';

/**
 * DTO for media upload
 * TASK-2-03: MediaAsset CRUD
 */

export class UploadMediaDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  tags?: string; // Comma-separated tags
}
