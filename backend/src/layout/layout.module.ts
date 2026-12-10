import { Module } from '@nestjs/common';
import { LayoutController } from './layout.controller';
import { LayoutService } from './layout.service';
import { LayoutZoneService } from './layout-zone.service';

/**
 * LayoutModule
 * 
 * TASK-2-06: Layout CRUD
 * TASK-2-07: Layout Update, Delete, Duplicate
 * TASK-2-08: Layout Zones CRUD
 * 
 * @author AI Assistant
 * @date 2026-12-08
 */
@Module({
  controllers: [LayoutController],
  providers: [LayoutService, LayoutZoneService],
  exports: [LayoutService, LayoutZoneService],
})
export class LayoutModule {}
