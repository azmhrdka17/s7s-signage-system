import { IsString, IsInt, IsNumber, Min, Max, IsOptional, IsObject, IsIn, ValidateIf } from 'class-validator';

/**
 * DTO for updating layout zone
 * TASK-2-08: Layout Zones CRUD
 */

export class UpdateZoneDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  x?: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  y?: number;

  @IsNumber()
  @Min(0.1)
  @Max(100)
  @IsOptional()
  width?: number;

  @IsNumber()
  @Min(0.1)
  @Max(100)
  @IsOptional()
  height?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  zIndex?: number;

  @IsString()
  @IsIn(['rect', 'rounded', 'circle'])
  @IsOptional()
  shape?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  borderRadius?: number;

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
