import { IsString, IsInt, IsNumber, Min, Max, IsOptional, IsObject, IsIn, ValidateIf } from 'class-validator';

/**
 * DTO for creating layout zone
 * TASK-2-08: Layout Zones CRUD
 * 
 * Validation: widgetType XOR playlistId (can be both null during edit)
 */

export class CreateZoneDto {
  @IsString()
  name: string; // e.g., "Header Zone", "Main Content"

  @IsNumber()
  @Min(0)
  @Max(100)
  x: number; // Position X in percentage (0-100)

  @IsNumber()
  @Min(0)
  @Max(100)
  y: number; // Position Y in percentage (0-100)

  @IsNumber()
  @Min(0.1)
  @Max(100)
  width: number; // Width in percentage (0.1-100)

  @IsNumber()
  @Min(0.1)
  @Max(100)
  height: number; // Height in percentage (0.1-100)

  @IsInt()
  @Min(0)
  @IsOptional()
  zIndex?: number = 0; // Stacking order (higher = on top)

  @IsString()
  @IsIn(['rect', 'rounded', 'circle'])
  @IsOptional()
  shape?: string; // rect, rounded, circle

  @IsInt()
  @Min(0)
  @IsOptional()
  borderRadius?: number; // Border radius in pixels

  @IsObject()
  @IsOptional()
  zoneConfig?: any; // Styling: background, border, opacity, padding

  @IsString()
  @IsOptional()
  @ValidateIf((o) => !o.playlistId) // Can be null if playlistId provided
  widgetType?: string; // running_text, datetime, queue_widget, etc.

  @IsObject()
  @IsOptional()
  widgetConfig?: any; // Widget-specific config (validated against MediaType schema)

  @IsString()
  @IsOptional()
  @ValidateIf((o) => !o.widgetType) // Can be null if widgetType provided
  playlistId?: string; // XOR with widgetType
}
