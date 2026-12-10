import { IsString, IsInt, Min } from 'class-validator';

/**
 * DTO for adding item to playlist
 * TASK-2-11: Playlist Items
 */

export class AddPlaylistItemDto {
  @IsString()
  mediaAssetId: string;

  @IsInt()
  @Min(1)
  durationSec: number; // Display duration in seconds
}
