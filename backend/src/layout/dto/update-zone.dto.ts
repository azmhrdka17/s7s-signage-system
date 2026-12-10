import { IsString, IsInt, Min, IsOptional, IsObject, ValidateIf } from 'class-validator';

/**
 * DTO for updating layout zone
 * TASK-2-08: Layout Zones CRUD
 */

export class UpdateZoneDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  x?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  y?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  width?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  height?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  zIndex?: number;

  @IsObject()
  @IsOptional()
  zoneConfig?: any;

  @IsString()
  @IsOptional()
  @ValidateIf((o) => !o.playlistId)
  widgetType?: string;

  @IsObject()
  @IsOptional()
  widgetConfig?: any;

  @IsString()
  @IsOptional()
  @ValidateIf((o) => !o.widgetType)
  playlistId?: string;
}
