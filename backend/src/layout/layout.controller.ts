import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { LayoutService } from './layout.service';
import { LayoutZoneService } from './layout-zone.service';
import { CreateLayoutDto } from './dto/create-layout.dto';
import { UpdateLayoutDto } from './dto/update-layout.dto';
import { QueryLayoutDto } from './dto/query-layout.dto';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

/**
 * LayoutController - Complete Implementation
 * 
 * TASK-2-06: Layout CRUD (Create, List, Get)
 * TASK-2-07: Layout Update, Delete, Duplicate
 * TASK-2-08: Layout Zones CRUD
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Controller('api/v1/layouts')
export class LayoutController {
  constructor(
    private readonly layoutService: LayoutService,
    private readonly layoutZoneService: LayoutZoneService,
  ) {}

  /**
   * Create new layout
   * 
   * @permission layout:create
   */
  @Post()
  @RequirePermissions('layout:create')
  async create(@Body() dto: CreateLayoutDto, @CurrentUser() user: any) {
    return this.layoutService.create(dto, user.tenantId, user.sub);
  }

  /**
   * List layouts (paginated)
   * 
   * @permission layout:read
   */
  @Get()
  @RequirePermissions('layout:read')
  async list(@Query() query: QueryLayoutDto, @CurrentUser() user: any) {
    return this.layoutService.list(user.tenantId, query);
  }

  /**
   * Get single layout
   * 
   * @permission layout:read
   */
  @Get(':id')
  @RequirePermissions('layout:read')
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.layoutService.findOne(id, user.tenantId);
  }

  /**
   * Update layout
   * 
   * @permission layout:update
   */
  @Put(':id')
  @RequirePermissions('layout:update')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateLayoutDto,
    @CurrentUser() user: any,
  ) {
    return this.layoutService.update(id, dto, user.tenantId, user.sub);
  }

  /**
   * Delete layout (soft delete)
   * 
   * @permission layout:delete
   */
  @Delete(':id')
  @RequirePermissions('layout:delete')
  async delete(@Param('id') id: string, @CurrentUser() user: any) {
    return this.layoutService.delete(id, user.tenantId, user.sub);
  }

  /**
   * Duplicate layout (copy with zones)
   * 
   * @permission layout:create
   */
  @Post(':id/duplicate')
  @RequirePermissions('layout:create')
  async duplicate(@Param('id') id: string, @CurrentUser() user: any) {
    return this.layoutService.duplicate(id, user.tenantId, user.sub);
  }

  /**
   * Publish layout (create snapshot)
   * 
   * @permission layout:publish
   */
  @Post(':id/publish')
  @RequirePermissions('layout:publish')
  async publish(@Param('id') id: string, @CurrentUser() user: any) {
    return this.layoutService.publish(id, user.tenantId, user.sub);
  }

  // ==================== ZONE MANAGEMENT ====================

  /**
   * Get all zones for a layout
   * 
   * @permission layout:read
   */
  @Get(':id/zones')
  @RequirePermissions('layout:read')
  async getZones(@Param('id') layoutId: string, @CurrentUser() user: any) {
    return this.layoutZoneService.getZones(layoutId, user.tenantId);
  }

  /**
   * Add zone to layout
   * 
   * @permission layout:update
   */
  @Post(':id/zones')
  @RequirePermissions('layout:update')
  async addZone(
    @Param('id') layoutId: string,
    @Body() dto: CreateZoneDto,
    @CurrentUser() user: any,
  ) {
    return this.layoutZoneService.addZone(layoutId, dto, user.tenantId);
  }

  /**
   * Update zone
   * 
   * @permission layout:update
   */
  @Put(':id/zones/:zoneId')
  @RequirePermissions('layout:update')
  async updateZone(
    @Param('id') layoutId: string,
    @Param('zoneId') zoneId: string,
    @Body() dto: UpdateZoneDto,
    @CurrentUser() user: any,
  ) {
    return this.layoutZoneService.updateZone(layoutId, zoneId, dto, user.tenantId);
  }

  /**
   * Delete zone
   * 
   * @permission layout:update
   */
  @Delete(':id/zones/:zoneId')
  @RequirePermissions('layout:update')
  async deleteZone(
    @Param('id') layoutId: string,
    @Param('zoneId') zoneId: string,
    @CurrentUser() user: any,
  ) {
    return this.layoutZoneService.deleteZone(layoutId, zoneId, user.tenantId);
  }
}
