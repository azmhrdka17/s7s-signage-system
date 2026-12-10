import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsDefined, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { SettingsService } from './settings.service';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';

class UpsertSettingDto {
  @IsString()
  key: string;

  @IsDefined()
  value: any;

  @IsOptional()
  @IsString()
  description?: string;
}

class BulkUpsertSettingsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpsertSettingDto)
  items: UpsertSettingDto[];
}

@ApiTags('Settings')
@ApiBearerAuth()
@Controller('api/v1/settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get merged global and tenant settings' })
  async getAll(@CurrentUser('tenantId') tenantId: string) {
    const [settings, detailed] = await Promise.all([
      this.settingsService.getAll(tenantId),
      this.settingsService.getDetailed(tenantId),
    ]);
    return {
      data: settings,
      items: detailed,
    };
  }

  @RequirePermissions('settings:manage')
  @Put()
  @ApiOperation({ summary: 'Create or update a tenant setting' })
  async upsert(
    @Body() dto: UpsertSettingDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    const result = await this.settingsService.upsertTenantSetting(
      user.tenantId,
      dto.key,
      dto.value,
      user.userId,
      dto.description,
    );
    return { data: result };
  }

  @RequirePermissions('settings:manage')
  @Put('bulk')
  @ApiOperation({ summary: 'Bulk update tenant settings' })
  async bulkUpsert(
    @Body() dto: BulkUpsertSettingsDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    const results = [];
    for (const item of dto.items) {
      results.push(
        await this.settingsService.upsertTenantSetting(
          user.tenantId,
          item.key,
          item.value,
          user.userId,
          item.description,
        ),
      );
    }
    return { data: results };
  }

  @RequirePermissions('settings:manage')
  @Post('reload')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reload tenant settings cache from database' })
  async reload(@CurrentUser('tenantId') tenantId: string) {
    await this.settingsService.reload(tenantId);
    return { message: 'Settings reloaded successfully' };
  }
}
