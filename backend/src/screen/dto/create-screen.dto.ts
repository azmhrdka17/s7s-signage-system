import { IsString, IsOptional, IsNotEmpty, MaxLength } from 'class-validator';

/**
 * DTO for manually creating a screen (without pairing code)
 * Used for bulk screen registration or admin setup
 */
export class CreateScreenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  code?: string; // Optional human-readable code

  @IsString()
  @IsOptional()
  @MaxLength(100)
  groupName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  location?: string;
}
