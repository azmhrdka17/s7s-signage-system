import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ScreenService } from './screen.service';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PairScreenDto, CreateScreenDto, UpdateScreenDto } from './dto';
import { Public } from '../auth/decorators/public.decorator';

/**
 * ScreenController - Screen Management Endpoints
 *
 * TASK-2-12: Screen Pairing
 * FASE-2: Screen CRUD
 *
 * Endpoints:
 * - POST /screens (create manually) - ADMIN
 * - POST /screens/pairing-code (generate code) - ADMIN
 * - POST /screens/pair (pair with code) - PUBLIC
 * - GET /screens (list screens) - ADMIN
 * - GET /screens/:id (get screen) - ADMIN
 * - PUT /screens/:id (update metadata) - ADMIN
 * - PUT /screens/:id/layout (assign layout) - ADMIN
 * - DELETE /screens/:id (unpair) - ADMIN
 *
 * @author AI Assistant
 * @date 2026-12-09
 */
@Controller('api/v1/screens')
export class ScreenController {
  constructor(private readonly screenService: ScreenService) {}

  /**
   * Create screen manually (without pairing code)
   * For bulk registration or admin setup
   */
  @Post()
  @RequirePermissions('screen:create')
  async createScreen(@Body() dto: CreateScreenDto, @CurrentUser() user: any) {
    return this.screenService.createScreen(user.tenantId, dto);
  }

  /**
   * Generate pairing code
   * Rate limited: 5 requests per minute per IP
   */
  @Post('pairing-code')
  @RequirePermissions('screen:create')
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5/min
  async generatePairingCode(@CurrentUser() user: any) {
    return this.screenService.generatePairingCode(user.tenantId);
  }

  /**
   * Pair screen with code (PUBLIC endpoint)
   * No authentication needed - uses pairing code
   */
  @Post('pair')
  @Public()
  async pairScreen(@Body() dto: PairScreenDto) {
    return this.screenService.pairScreen(dto);
  }

  /**
   * List all screens for tenant
   */
  @Get()
  @RequirePermissions('screen:read')
  async listScreens(@CurrentUser() user: any) {
    return this.screenService.listScreens(user.tenantId);
  }

  /**
   * Get single screen
   */
  @Get(':id')
  @RequirePermissions('screen:read')
  async getScreen(@Param('id') id: string, @CurrentUser() user: any) {
    return this.screenService.getScreen(id, user.tenantId);
  }

  /**
   * Update screen metadata (name, code, group, location, layout)
   */
  @Put(':id')
  @RequirePermissions('screen:update')
  async updateScreen(
    @Param('id') id: string,
    @Body() dto: UpdateScreenDto,
    @CurrentUser() user: any,
  ) {
    return this.screenService.updateScreen(id, user.tenantId, dto);
  }

  /**
   * Assign layout to screen (shortcut endpoint)
   */
  @Put(':id/layout')
  @RequirePermissions('screen:update')
  async assignLayout(
    @Param('id') id: string,
    @Body('layoutId') layoutId: string,
    @CurrentUser() user: any,
  ) {
    return this.screenService.assignLayout(id, layoutId, user.tenantId);
  }

  /**
   * Delete screen (unpair)
   */
  @Delete(':id')
  @RequirePermissions('screen:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteScreen(@Param('id') id: string, @CurrentUser() user: any) {
    await this.screenService.deleteScreen(id, user.tenantId);
  }

  /**
   * Get screen by signage code (PUBLIC endpoint for player)
   * Returns screen with active layout and zones for rendering
   */
  @Get('code/:signageCode')
  @Public()
  async getScreenByCode(@Param('signageCode') signageCode: string) {
    return this.screenService.getScreenByCode(signageCode);
  }
}

