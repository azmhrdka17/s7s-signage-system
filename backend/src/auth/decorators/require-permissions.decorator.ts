import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Decorator to require specific permissions for an endpoint
 * 
 * @example
 * @RequirePermissions('user:read')
 * @Get()
 * findAll() { ... }
 * 
 * @example Multiple permissions (user needs ALL of them)
 * @RequirePermissions('user:read', 'user:update')
 * @Put(':id')
 * update() { ... }
 */
export const RequirePermissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
