import { IsString, IsInt, Min, IsOptional, IsEnum } from 'class-validator';

/**
 * DTO for creating layout
 * TASK-2-06: Layout CRUD
 */

export class CreateLayoutDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(1)
  @IsOptional()
  resolutionWidth?: number = 1920;

  @IsInt()
  @Min(1)
  @IsOptional()
  resolutionHeight?: number = 1080;

  @IsEnum(['landscape', 'portrait'])
  @IsOptional()
  orientation?: string = 'landscape';

  @IsOptional()
  isTemplate?: boolean = false;
}
