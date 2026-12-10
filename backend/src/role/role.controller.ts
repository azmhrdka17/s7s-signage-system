import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { RoleService } from './role.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';

class ToggleRoleStatusDto {
  @IsBoolean()
  isActive: boolean;
}

@ApiTags('Roles & Permissions')
@ApiBearerAuth()
@Controller('api/v1/roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @RequirePermissions('role:read')
  @Get('permissions')
  @ApiOperation({ summary: 'List all available granular permissions' })
  listPermissions() {
    return this.roleService.listPermissions();
  }

  @RequirePermissions('role:create')
  @Post()
  @ApiOperation({ summary: 'Create dynamic role in current tenant' })
  create(
    @Body() createRoleDto: CreateRoleDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.roleService.create(createRoleDto, user.tenantId, user.userId);
  }

  @RequirePermissions('role:read')
  @Get()
  @ApiOperation({ summary: 'List all roles in current tenant' })
  findAll(@CurrentUser('tenantId') tenantId: string) {
    return this.roleService.findAll(tenantId);
  }

  @RequirePermissions('role:read')
  @Get(':id')
  @ApiOperation({ summary: 'Get role detail' })
  findOne(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.roleService.findOne(id, tenantId);
  }

  @RequirePermissions('role:update')
  @Put(':id')
  @ApiOperation({ summary: 'Update role name, status, or permission matrix' })
  update(
    @Param('id') id: string,
    @Body() updateRoleDto: UpdateRoleDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.roleService.update(id, updateRoleDto, user.tenantId, user.userId);
  }

  @RequirePermissions('role:update')
  @Patch(':id/status')
  @ApiOperation({ summary: 'Activate or deactivate role' })
  toggleStatus(
    @Param('id') id: string,
    @Body() body: ToggleRoleStatusDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.roleService.toggleStatus(id, body.isActive, user.tenantId, user.userId);
  }

  @RequirePermissions('role:delete')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete custom role' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.roleService.remove(id, user.tenantId, user.userId);
  }
}
