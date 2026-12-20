import { IsString, IsOptional, IsBoolean } from 'class-validator';

/**
 * DTO for updating playlist
 * TASK-2-10: Playlist CRUD
 */

export class UpdatePlaylistDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
