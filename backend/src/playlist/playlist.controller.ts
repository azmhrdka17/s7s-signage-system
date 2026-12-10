import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PlaylistService } from './playlist.service';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  CreatePlaylistDto,
  UpdatePlaylistDto,
  QueryPlaylistDto,
  AddPlaylistItemDto,
  ReorderPlaylistItemsDto,
} from './dto';

@Controller('api/v1/playlists')
export class PlaylistController {
  constructor(private readonly playlistService: PlaylistService) {}

  @Post()
  @RequirePermissions('playlist.create')
  async create(
    @Body() createDto: CreatePlaylistDto,
    @CurrentUser() user: any,
  ) {
    return this.playlistService.create(createDto, user.tenantId);
  }

  @Get()
  @RequirePermissions('playlist.read')
  async findAll(@Query() query: QueryPlaylistDto, @CurrentUser() user: any) {
    return this.playlistService.list(user.tenantId, query);
  }

  @Get(':id')
  @RequirePermissions('playlist.read')
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.playlistService.findOne(id, user.tenantId);
  }

  @Put(':id')
  @RequirePermissions('playlist.update')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdatePlaylistDto,
    @CurrentUser() user: any,
  ) {
    return this.playlistService.update(id, updateDto, user.tenantId);
  }

  @Delete(':id')
  @RequirePermissions('playlist.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @CurrentUser() user: any) {
    await this.playlistService.delete(id, user.tenantId);
  }

  @Post(':id/items')
  @RequirePermissions('playlist.update')
  async addItem(
    @Param('id') id: string,
    @Body() addItemDto: AddPlaylistItemDto,
    @CurrentUser() user: any,
  ) {
    return this.playlistService.addItem(id, addItemDto, user.tenantId);
  }

  @Delete(':id/items/:itemId')
  @RequirePermissions('playlist.update')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @CurrentUser() user: any,
  ) {
    await this.playlistService.removeItem(id, itemId, user.tenantId);
  }

  @Put(':id/items/reorder')
  @RequirePermissions('playlist.update')
  async reorderItems(
    @Param('id') id: string,
    @Body() reorderDto: ReorderPlaylistItemsDto,
    @CurrentUser() user: any,
  ) {
    return this.playlistService.reorderItems(id, reorderDto, user.tenantId);
  }
}
