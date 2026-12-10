/**
 * TASK-1-07: Tenant Extraction Utility (Explicit, Not Auto-Injection)
 * 
 * Provides utility to extract tenant_id from JWT user context
 * Does NOT auto-inject into Prisma queries (explicit parameter passing)
 * 
 * Reason: Login endpoint, player endpoints, and legacy queue endpoint 
 * do not have JWT user context. Explicit tenant_id parameter passing 
 * avoids conflicts.
 * 
 * @author AI Assistant
 * @date 2024-11-19
 */

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

/**
 * User payload from JWT (decoded token)
 */
export interface JwtUser {
  userId: string;
  tenantId: string;
  email: string;
  permissions: string[];
}

/**
 * Request with user attached (after JWT validation)
 */
export interface AuthenticatedRequest extends Request {
  user?: JwtUser;
}

@Injectable()
export class TenantService {
  /**
   * Extract tenant_id from request (JWT user context)
   * 
   * @param request Express request object
   * @returns tenant_id from JWT claims
   * @throws UnauthorizedException if user not authenticated
   * 
   * @example
   * async listUsers(@Req() req: Request) {
   *   const tenantId = this.tenantService.getTenantIdFromRequest(req);
   *   return this.userService.list(tenantId);
   * }
   */
  getTenantIdFromRequest(request: Request): string {
    const user = (request as AuthenticatedRequest).user;

    if (!user || !user.tenantId) {
      throw new UnauthorizedException('User context not found in request');
    }

    return user.tenantId;
  }

  /**
   * Extract user_id from request (JWT user context)
   * 
   * @param request Express request object
   * @returns user_id from JWT claims
   * @throws UnauthorizedException if user not authenticated
   */
  getUserIdFromRequest(request: Request): string {
    const user = (request as AuthenticatedRequest).user;

    if (!user || !user.userId) {
      throw new UnauthorizedException('User context not found in request');
    }

    return user.userId;
  }

  /**
   * Get full user context from request
   * 
   * @param request Express request object
   * @returns Full JwtUser object
   * @throws UnauthorizedException if user not authenticated
   */
  getUserFromRequest(request: Request): JwtUser {
    const user = (request as AuthenticatedRequest).user;

    if (!user) {
      throw new UnauthorizedException('User context not found in request');
    }

    return user;
  }

  /**
   * Check if user has specific permission
   * 
   * @param request Express request object
   * @param permission Permission name (e.g. 'user:read')
   * @returns true if user has permission
   */
  hasPermission(request: Request, permission: string): boolean {
    const user = (request as AuthenticatedRequest).user;

    if (!user || !user.permissions) {
      return false;
    }

    return user.permissions.includes(permission);
  }
}

/**
 * USAGE PATTERN (Explicit Tenant Passing):
 * 
 * // In Controller
 * @Get()
 * async list(@Req() req: Request) {
 *   const tenantId = this.tenantService.getTenantIdFromRequest(req);
 *   return this.userService.list(tenantId); // Explicit parameter
 * }
 * 
 * // In Service
 * async list(tenantId: string) {
 *   return this.prisma.user.findMany({
 *     where: { tenantId }, // Explicit filter
 *   });
 * }
 * 
 * // Why not auto-injection?
 * // - Login endpoint: No JWT yet (user logs in to get token)
 * // - Player endpoints: Use screen_token (not user JWT)
 * // - Legacy queue: No authentication
 * // - Explicit passing is clearer and avoids edge cases
 */
