import { IsOptional, IsString, IsInt, Min, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO for media query/filter
 * TASK-2-03: MediaAsset CRUD
 */

export class QueryMediaDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  search?: string; // Search in title/filename

  @IsOptional()
  @IsString()
  mediaTypeId?: string; // Filter by media type UUID

  @IsOptional()
  @IsString()
  tags?: string; // Filter by tags (comma-separated)
}
