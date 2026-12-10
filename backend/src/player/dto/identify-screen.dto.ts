import { IsString, MinLength } from 'class-validator';

/**
 * DTO for screen identification
 * TASK-2-16: Player API
 */

export class IdentifyScreenDto {
  @IsString()
  @MinLength(10)
  token: string; // Screen token (64-char hex)
}
