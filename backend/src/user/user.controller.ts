import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsIn } from 'class-validator';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUserDto } from './dto/query-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';
import { CurrentUser, CurrentUserPayload } from '../auth/decorators/current-user.decorator';

class ToggleUserStatusDto {
  @IsBoolean()
  isActive: boolean;
}

class UpdateLocaleDto {
  @IsIn(['id', 'en'])
  locale: string;
}

@ApiTags('Users')
@ApiBearerAuth()
@Controller('api/v1/users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile with active roles & permissions' })
  getProfile(@CurrentUser('userId') userId: string) {
    return this.userService.getProfile(userId);
  }

  @Put('me/password')
  @ApiOperation({ summary: 'Change current user password' })
  changePassword(
    @Body() changePasswordDto: ChangePasswordDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.userService.changePassword(
      user.userId,
      changePasswordDto.currentPassword,
      changePasswordDto.newPassword,
      changePasswordDto.confirmPassword,
      user.tokenType === 'temp',
    );
  }

  @Put('me/locale')
  @ApiOperation({ summary: 'Update preferred UI locale for current user' })
  updateLocale(
    @Body() body: UpdateLocaleDto,
    @CurrentUser('userId') userId: string,
  ) {
    return this.userService.updateLocale(userId, body.locale);
  }

  @RequirePermissions('user:create')
  @Post()
  @ApiOperation({ summary: 'Create user in current tenant' })
  create(
    @Body() createUserDto: CreateUserDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.userService.create(createUserDto, user.tenantId, user.userId);
  }

  @RequirePermissions('user:read')
  @Get()
  @ApiOperation({ summary: 'List paginated users in current tenant' })
  findAll(
    @Query() query: QueryUserDto,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.userService.findAll(query, tenantId);
  }

  @RequirePermissions('user:read')
  @Get(':id')
  @ApiOperation({ summary: 'Get user details' })
  findOne(
    @Param('id') id: string,
    @CurrentUser('tenantId') tenantId: string,
  ) {
    return this.userService.findOne(id, tenantId);
  }

  @RequirePermissions('user:update')
  @Put(':id')
  @ApiOperation({ summary: 'Update user details and roles' })
  update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.userService.update(id, updateUserDto, user.tenantId, user.userId);
  }

  @RequirePermissions('user:update')
  @Patch(':id/status')
  @ApiOperation({ summary: 'Activate or deactivate user' })
  toggleStatus(
    @Param('id') id: string,
    @Body() body: ToggleUserStatusDto,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.userService.toggleStatus(id, body.isActive, user.tenantId, user.userId);
  }

  @RequirePermissions('user:delete')
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Soft delete user' })
  remove(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.userService.remove(id, user.tenantId, user.userId);
  }

  @RequirePermissions('user:reset_password')
  @Post(':id/reset-password')
  @ApiOperation({ summary: 'Reset user password and generate temporary password' })
  resetPassword(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserPayload,
  ) {
    return this.userService.resetPassword(id, user.tenantId, user.userId);
  }
}
