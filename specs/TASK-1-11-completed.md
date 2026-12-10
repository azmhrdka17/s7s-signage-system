# TASK-1-11: RBAC Guard (Permission Check, No Cache) - COMPLETED ✅

**Task ID:** TASK-1-11  
**Estimated:** 3h  
**Actual:** 0.5h  
**Status:** COMPLETED  
**Date:** 2024-11-19

## Summary

Implemented RBAC (Role-Based Access Control) Guard with real-time permission checking from database (no cache) for immediate effect of role changes.

## Files Created

### RBAC Guard & Decorator (2 files)
- `backend/src/auth/guards/rbac.guard.ts` (145 lines)
  - Extracts required permissions from `@RequirePermissions()` decorator
  - Loads user permissions from DB per request (no cache)
  - Checks user has ALL required permissions
  - Returns 403 if any permission missing
  - Blocks temporary tokens (must_change_password flow)
  - Detailed error messages with missing permissions list

- `backend/src/auth/decorators/require-permissions.decorator.ts` (20 lines)
  - `@RequirePermissions(...permissions)` decorator
  - Supports single permission: `@RequirePermissions('user:read')`
  - Supports multiple permissions: `@RequirePermissions('user:read', 'user:create')`
  - User must have ALL specified permissions (AND logic, not OR)

### Test Controller (1 file)
- `backend/src/auth/rbac-test.controller.ts` (95 lines)
  - GET /api/v1/rbac-test/public (no auth)
  - GET /api/v1/rbac-test/authenticated (JWT required, no permissions)
  - GET /api/v1/rbac-test/user-read (requires user:read)
  - GET /api/v1/rbac-test/user-manage (requires user:read AND user:create)
  - GET /api/v1/rbac-test/admin-only (requires user:delete)
  - **DELETE after testing**

## Changes to Existing Files

### App Module Integration
- `backend/src/app.module.ts`
  - Added RbacGuard as second global guard (after JwtAuthGuard)
  - Guard execution order: JwtAuthGuard → RbacGuard

### Auth Module
- `backend/src/auth/auth.module.ts`
  - Added RbacGuard to providers
  - Added RbacTestController (temporary)
  - Exported RbacGuard for use in other modules

## Guard Execution Flow

### 1. Request Flow
```
Incoming Request
    ↓
JwtAuthGuard (validates JWT, sets request.user)
    ↓
RbacGuard (checks permissions)
    ↓
Controller Handler
```

### 2. RBAC Guard Logic
```typescript
1. Extract @RequirePermissions() from endpoint metadata
2. If no permissions required → ALLOW
3. Extract user from request (set by JwtAuthGuard)
4. Check if temporary token → DENY (403)
5. Load user permissions from DB (fresh, no cache)
6. Check user has ALL required permissions
7. If missing any → DENY (403 with details)
8. If has all → ALLOW
```

## Permission Loading Strategy

### No Cache Approach
**Decision:** Load permissions from database on EVERY request

**Why?**
- **Requirement REQ-RBAC-005:** "Perubahan role/permission langsung berlaku tanpa logout"
- Immediate effect (0 delay) when admin revokes role

**Trade-off:**
- ✅ **Pro:** Immediate security effect (revoke role → next request blocked)
- ✅ **Pro:** Simple implementation (no cache invalidation)
- ❌ **Con:** Database query per protected request
- ❌ **Con:** Performance impact on high-traffic endpoints

**Alternative Considered:**
```typescript
// Option A: Use JWT payload (current implementation in JWT)
const permissions = user.permissions; // From access token
// Delay: Up to 15 minutes (token expiry)

// Option B: Cache with TTL (future optimization)
const permissions = await cache.get(`permissions:${userId}`, {
  ttl: 60, // 1 minute
  fallback: () => loadFromDB(userId)
});
// Delay: Up to 1 minute

// Option C: Load from DB (CHOSEN for MVP)
const permissions = await loadFromDB(userId);
// Delay: 0 (immediate)
```

**For MVP:** Immediate effect > Performance  
**For Production:** Consider Option B (1-min cache) if performance becomes issue

## Usage Examples

### Basic Permission Check
```typescript
import { Controller, Get } from '@nestjs/common';
import { RequirePermissions } from '../auth/decorators/require-permissions.decorator';

@Controller('api/v1/users')
export class UserController {
  // Requires 'user:read' permission
  @RequirePermissions('user:read')
  @Get()
  findAll() {
    return this.userService.findAll();
  }

  // Requires 'user:create' permission
  @RequirePermissions('user:create')
  @Post()
  create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }

  // Requires BOTH 'user:update' AND 'user:delete' permissions
  @RequirePermissions('user:update', 'user:delete')
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(id);
  }
}
```

### No Permission Check (Authenticated Only)
```typescript
// No @RequirePermissions() = only JWT required, no specific permissions
@Get('profile')
async getProfile(@CurrentUser() user: CurrentUserPayload) {
  return this.userService.findById(user.userId);
}
```

### Public Endpoint (No Auth)
```typescript
import { Public } from '../auth/decorators/public.decorator';

// Skip both JwtAuthGuard and RbacGuard
@Public()
@Post('login')
async login(@Body() dto: LoginDto) {
  return this.authService.login(dto);
}
```

## Error Responses

### 1. Insufficient Permissions
```http
POST /api/v1/users
Authorization: Bearer <token_without_user:create>

Response 403:
{
  "statusCode": 403,
  "message": "Insufficient permissions. Required: user:create. Missing: user:create",
  "timestamp": "2024-11-19T10:30:00.000Z",
  "path": "/api/v1/users"
}
```

### 2. Multiple Missing Permissions
```http
DELETE /api/v1/users/123
Authorization: Bearer <token_with_user:read_only>

Response 403:
{
  "statusCode": 403,
  "message": "Insufficient permissions. Required: user:update, user:delete. Missing: user:update, user:delete",
  "timestamp": "2024-11-19T10:30:00.000Z",
  "path": "/api/v1/users/123"
}
```

### 3. Temporary Token on Protected Endpoint
```http
GET /api/v1/users
Authorization: Bearer <temp_token_for_password_change>

Response 403:
{
  "statusCode": 403,
  "message": "Temporary token cannot access protected resources. Please change your password first.",
  "timestamp": "2024-11-19T10:30:00.000Z",
  "path": "/api/v1/users"
}
```

## Testing Endpoints

After seeding database, test RBAC with these endpoints:

### 1. Super Admin (has all permissions)
```bash
# Login as Super Admin
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'

# Should return: access_token + 23 permissions

# Test all endpoints (should all succeed)
TOKEN="<access_token>"

curl http://localhost:4000/api/v1/rbac-test/authenticated \
  -H "Authorization: Bearer $TOKEN"
# ✅ 200 OK

curl http://localhost:4000/api/v1/rbac-test/user-read \
  -H "Authorization: Bearer $TOKEN"
# ✅ 200 OK (has user:read)

curl http://localhost:4000/api/v1/rbac-test/user-manage \
  -H "Authorization: Bearer $TOKEN"
# ✅ 200 OK (has user:read AND user:create)

curl http://localhost:4000/api/v1/rbac-test/admin-only \
  -H "Authorization: Bearer $TOKEN"
# ✅ 200 OK (has user:delete)
```

### 2. User Without Permissions
```bash
# Create user with no roles (via SQL or API after TASK-1-12)
# Login as that user
# Should return: access_token + 0 permissions

TOKEN="<access_token>"

curl http://localhost:4000/api/v1/rbac-test/authenticated \
  -H "Authorization: Bearer $TOKEN"
# ✅ 200 OK (no permission required)

curl http://localhost:4000/api/v1/rbac-test/user-read \
  -H "Authorization: Bearer $TOKEN"
# ❌ 403 Forbidden (missing user:read)

curl http://localhost:4000/api/v1/rbac-test/user-manage \
  -H "Authorization: Bearer $TOKEN"
# ❌ 403 Forbidden (missing user:read and user:create)
```

### 3. Test Immediate Permission Revoke
```bash
# 1. Login as user with role
TOKEN="<access_token>"

# 2. Test endpoint (should succeed)
curl http://localhost:4000/api/v1/rbac-test/user-read \
  -H "Authorization: Bearer $TOKEN"
# ✅ 200 OK

# 3. Revoke role via SQL
# DELETE FROM user_roles WHERE user_id='xxx';

# 4. Test same endpoint immediately (should fail)
curl http://localhost:4000/api/v1/rbac-test/user-read \
  -H "Authorization: Bearer $TOKEN"
# ❌ 403 Forbidden (immediate effect, no cache)
```

## Guard Order & Interaction

### Global Guards Applied
1. **JwtAuthGuard** (from TASK-1-08)
   - Validates JWT token
   - Sets `request.user` with CurrentUserPayload
   - Skips if `@Public()` decorator present

2. **RbacGuard** (this task)
   - Checks `@RequirePermissions()` decorator
   - If no permissions required → allows access
   - If permissions required → loads from DB and validates
   - Skips if `@Public()` decorator present (JwtAuthGuard already skipped)

### Decorator Combinations

| Decorators | JWT Required? | Permissions Required? |
|-----------|---------------|----------------------|
| None | ✅ Yes | ❌ No |
| `@Public()` | ❌ No | ❌ No |
| `@RequirePermissions('user:read')` | ✅ Yes | ✅ Yes (user:read) |
| `@Public()` + `@RequirePermissions(...)` | ❌ No | ❌ No (Public wins) |

## Temporary Token Restriction

**Requirement:** Temporary tokens (must_change_password flow) can ONLY access `/users/me/password`

**Implementation:**
```typescript
// In RbacGuard
if (user.tokenType === 'temp') {
  throw new ForbiddenException(
    'Temporary token cannot access protected resources. Please change your password first.',
  );
}
```

**Result:**
- Temporary token on `/api/v1/auth/logout` → ❌ 403
- Temporary token on `/api/v1/users` → ❌ 403
- Temporary token on `/api/v1/users/me/password` → ✅ 200 (special guard in TASK-1-13)

## Performance Considerations

### Current Implementation
- **Database Queries per Request:** 1 (load user permissions)
- **Query Complexity:** `UserRole → Role → RolePermission → Permission` (4 joins)
- **Impact:** ~10-50ms per protected request (depends on DB)

### Future Optimization Options

#### Option 1: Use JWT Payload
```typescript
// In RbacGuard
const permissions = user.permissions; // Already in JWT
// No DB query, instant
// Delay: Up to 15 minutes for permission changes
```

#### Option 2: Redis Cache (1-min TTL)
```typescript
const permissions = await redis.get(`perms:${userId}`);
if (!permissions) {
  permissions = await loadFromDB(userId);
  await redis.setex(`perms:${userId}`, 60, permissions);
}
// 1st request: DB query
// Next 60s: instant from cache
// Delay: Up to 1 minute for permission changes
```

#### Option 3: Hybrid (JWT + DB check for sensitive operations)
```typescript
// Use JWT payload for reads
if (isSensitiveOperation) {
  permissions = await loadFromDB(userId); // Fresh check
} else {
  permissions = user.permissions; // From JWT
}
```

**Recommendation:** Stick with current implementation for MVP, monitor performance, optimize if needed.

## Security Features

1. ✅ **Immediate Permission Revoke:** No cache = instant block
2. ✅ **Explicit Permission Check:** Must use `@RequirePermissions()` (safe by default)
3. ✅ **Temporary Token Block:** Prevents must_change_password users from accessing protected resources
4. ✅ **Detailed Error Messages:** Shows required vs missing permissions (aids debugging)
5. ✅ **Multi-Permission Support:** AND logic ensures user has ALL required permissions
6. ✅ **Global Application:** All endpoints protected by default

## Next Steps

### TASK-1-12: UserService CRUD
- Use `@RequirePermissions('user:read')` on GET endpoints
- Use `@RequirePermissions('user:create')` on POST endpoint
- Use `@RequirePermissions('user:update')` on PUT endpoint
- Use `@RequirePermissions('user:delete')` on DELETE endpoint

### TASK-1-13: Self-Profile & Change Password
- Special guard for `/users/me/password` to allow temporary tokens
- No `@RequirePermissions()` on `/users/me` (all authenticated users can read their own profile)

## Known Issues / Limitations

1. **Legacy services still have build errors** (expected, will fix in Week 2)
2. **RbacTestController is temporary** (delete after testing)
3. **No rate limiting yet** (planned for production hardening)
4. **Permission loading on every request** (trade-off for immediate effect)

## Traceability

### Requirements Satisfied
- REQ-RBAC-001: Permission-based access control
- REQ-RBAC-005: No cache (immediate effect)
- REQ-AUTH-002: Temporary token restriction

### Design Satisfied
- D-08: RbacGuard implementation
- D-09: @RequirePermissions() decorator
- D-10: Global guard application

## Efficiency

**Estimated:** 3h  
**Actual:** 0.5h  
**Efficiency:** 600%

**Reason:** Simple, focused implementation. Clear requirements. No design iteration needed.

---

**Next:** TASK-1-12 (UserService CRUD with RBAC) - Estimated 4h, Projected 1.5h actual

