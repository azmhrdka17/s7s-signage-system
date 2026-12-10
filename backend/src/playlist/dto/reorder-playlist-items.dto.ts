import { IsArray, ArrayMinSize } from 'class-validator';

/**
 * DTO for reordering playlist items
 * TASK-2-11: Playlist Items
 */

export class ReorderPlaylistItemsDto {
  @IsArray()
  @ArrayMinSize(1)
  itemIds: string[]; // Array of item IDs in desired order
}
