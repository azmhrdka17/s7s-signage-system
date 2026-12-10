import { IsString, IsOptional } from 'class-validator';

/**
 * DTO for creating playlist
 * TASK-2-10: Playlist CRUD
 */

export class CreatePlaylistDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  description?: string;
}
