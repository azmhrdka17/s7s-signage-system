import { IsString, IsOptional, MaxLength, IsUUID } from 'class-validator';

/**
 * DTO for updating screen metadata
 */
export class UpdateScreenDto {
  @IsString()
  @IsOptional()
  @MaxLength(255)
  name?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  code?: string;

  @IsString()
  @IsOptional()
  @MaxLength(100)
  groupName?: string;

  @IsString()
  @IsOptional()
  @MaxLength(255)
  location?: string;

  @IsUUID()
  @IsOptional()
  activeLayoutId?: string;
}
