import { IsString, IsInt, Min, IsOptional, IsObject, ValidateIf } from 'class-validator';

/**
 * DTO for creating layout zone
 * TASK-2-08: Layout Zones CRUD
 * 
 * Validation: widgetType XOR playlistId (can be both null during edit)
 */

export class CreateZoneDto {
  @IsString()
  name: string; // e.g., "Header Zone", "Main Content"

  @IsInt()
  @Min(0)
  x: number; // Position X in pixels

  @IsInt()
  @Min(0)
  y: number; // Position Y in pixels

  @IsInt()
  @Min(1)
  width: number; // Width in pixels

  @IsInt()
  @Min(1)
  height: number; // Height in pixels

  @IsInt()
  @Min(0)
  @IsOptional()
  zIndex?: number = 0; // Stacking order (higher = on top)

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
