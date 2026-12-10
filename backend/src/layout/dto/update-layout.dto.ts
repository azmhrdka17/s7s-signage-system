import { IsString, IsInt, Min, IsOptional, IsEnum } from 'class-validator';

/**
 * DTO for updating layout
 * TASK-2-06: Layout CRUD
 */

export class UpdateLayoutDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  resolutionWidth?: number;

  @IsInt()
  @Min(1)
  @IsOptional()
  resolutionHeight?: number;

  @IsEnum(['landscape', 'portrait'])
  @IsOptional()
  orientation?: string;

  @IsOptional()
  isTemplate?: boolean;
}
