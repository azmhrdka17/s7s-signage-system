import { SetMetadata } from '@nestjs/common';

/**
 * Public decorator to skip JWT authentication
 * Used for endpoints that don't require authentication
 * 
 * Example: Pairing endpoint, health check, etc.
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
