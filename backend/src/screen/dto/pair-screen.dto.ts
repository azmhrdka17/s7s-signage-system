import { IsString, Length, Matches } from 'class-validator';

/**
 * DTO for pairing screen with code
 * TASK-2-12: Screen Pairing
 */

export class PairScreenDto {
  @IsString()
  @Length(6, 6)
  @Matches(/^[A-Z0-9]{6}$/, {
    message: 'Code must be 6 alphanumeric characters (uppercase)',
  })
  code: string;

  @IsString()
  name: string; // Screen display name
}
