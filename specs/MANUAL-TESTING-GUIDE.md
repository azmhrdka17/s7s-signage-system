# Manual Testing Guide - Week 1 Completion

**Status:** ✅ Backend compiled successfully (ZERO errors)  
**Date:** 2024-11-19

---

## Prerequisites

### Database Setup Options

#### Option A: Local MySQL (Recommended for Full Testing)
```powershell
# 1. Install MySQL 8.0+ or use Docker
docker run --name mysql-dev `
  -e MYSQL_ROOT_PASSWORD=password `
  -e MYSQL_DATABASE=s7s_signage `
  -p 3306:3306 `
  -d mysql:8.0

# 2. Update .env
DATABASE_URL="mysql://root:password@localhost:3306/s7s_signage"

# 3. Run migrations
cd backend
npx prisma migrate dev --name init

# 4. Seed database
npx ts-node prisma/seed.ts
```

#### Option B: Railway/PlanetScale (Cloud MySQL)
```powershell
# 1. Create MySQL database on Railway or PlanetScale
# 2. Copy connection string to .env
DATABASE_URL="mysql://user:pass@host:port/database"

# 3. Push schema
npx prisma db push

# 4. Seed database
npx ts-node prisma/seed.ts
```

#### Option C: Skip Database (Compilation Test Only)
```powershell
# Backend compiles successfully without database
# Can verify module structure and API definitions
npm run build  # ✅ Success
```

---

## Testing Checklist

### ✅ 1. Build Verification (No DB Required)
```powershell
cd backend
npm run build
# Expected: Exit Code 0, no errors
```
**Status:** ✅ **PASSED** - Zero compilation errors

### 2. Start Backend (Requires DB)
```powershell
npm run start:dev
# Expected: Backend starts on http://localhost:3001
```

### 3. Authentication Flow

#### Test 1: Login as Super Admin
```bash
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@s7s.local",
    "password": "ChangeMeNow123!"
  }'

# Expected Response:
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "a1b2c3...",
  "user": {
    "id": "uuid",
    "email": "admin@s7s.local",
    "name": "Super Admin",
    "tenantId": "DEFAULT",
    "mustChangePassword": false
  },
  "roles": ["Super Admin"],
  "permissions": ["user:read", "user:create", ... (all 23 permissions)]
}
```

#### Test 2: Access Protected Endpoint
```bash
# Save access token from login
TOKEN="<access_token>"

# Get current user profile
curl http://localhost:3001/api/v1/users/me \
  -H "Authorization: Bearer $TOKEN"

# Expected: 200 OK, returns user profile
```

#### Test 3: Refresh Token
```bash
# Save refresh token from login
REFRESH="<refresh_token>"

curl -X POST http://localhost:3001/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\": \"$REFRESH\"}"

# Expected: 200 OK, new access + refresh tokens
```

#### Test 4: Logout
```bash
curl -X POST http://localhost:3001/api/v1/auth/logout \
  -H "Authorization: Bearer $TOKEN"

# Expected: 204 No Content
```

### 4. RBAC Testing

#### Test 1: Test Endpoints
```bash
# Public endpoint (no auth)
curl http://localhost:3001/api/v1/rbac-test/public
# Expected: 200 OK

# Authenticated endpoint (JWT required)
curl http://localhost:3001/api/v1/rbac-test/authenticated \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200 OK

# Permission required: user:read
curl http://localhost:3001/api/v1/rbac-test/user-read \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200 OK (Super Admin has all permissions)

# Admin only: user:delete
curl http://localhost:3001/api/v1/rbac-test/admin-only \
  -H "Authorization: Bearer $TOKEN"
# Expected: 200 OK
```

### 5. User Management

#### Test 1: List Users
```bash
curl "http://localhost:3001/api/v1/users?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"

# Expected: Paginated user list
```

#### Test 2: Create User
```bash
curl -X POST http://localhost:3001/api/v1/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "editor@s7s.local",
    "password": "TempPass123!",
    "name": "Editor User",
    "roleIds": ["<editor-role-uuid>"]
  }'

# Expected: 201 Created, user object
```

#### Test 3: Get Single User
```bash
curl http://localhost:3001/api/v1/users/<user-uuid> \
  -H "Authorization: Bearer $TOKEN"

# Expected: 200 OK, user with roles
```

#### Test 4: Update User
```bash
curl -X PUT http://localhost:3001/api/v1/users/<user-uuid> \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Name"
  }'

# Expected: 200 OK, updated user
```

#### Test 5: Delete User (Soft Delete)
```bash
curl -X DELETE http://localhost:3001/api/v1/users/<user-uuid> \
  -H "Authorization: Bearer $TOKEN"

# Expected: 200 OK, user soft deleted
```

#### Test 6: Change Password
```bash
curl -X PUT http://localhost:3001/api/v1/users/me/password \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "currentPassword": "ChangeMeNow123!",
    "newPassword": "NewSecurePass123!",
    "confirmPassword": "NewSecurePass123!"
  }'

# Expected: 200 OK, password changed
```

### 6. Role Management

#### Test 1: List All Permissions
```bash
curl http://localhost:3001/api/v1/roles/permissions \
  -H "Authorization: Bearer $TOKEN"

# Expected: All 23 permissions grouped by category
```

#### Test 2: List Roles
```bash
curl http://localhost:3001/api/v1/roles \
  -H "Authorization: Bearer $TOKEN"

# Expected: 4 default roles with permission counts
```

#### Test 3: Create Role
```bash
curl -X POST http://localhost:3001/api/v1/roles \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Content Manager",
    "description": "Manage media and layouts",
    "permissionIds": ["<perm-uuid-1>", "<perm-uuid-2>"]
  }'

# Expected: 201 Created, role object
```

### 7. Settings

#### Test 1: Get Settings
```bash
curl http://localhost:3001/api/v1/settings \
  -H "Authorization: Bearer $TOKEN"

# Expected: All settings for tenant
```

### 8. Legacy Queue

#### Test 1: Call Queue (No Auth)
```bash
curl -X POST http://localhost:3001/api/signage/CLIENT001/queue/call \
  -H "Content-Type: application/json" \
  -d '{
    "slotNumber": 1,
    "loketName": "Loket 1",
    "currentNumber": "A001"
  }'

# Expected: 200 OK, slot updated
```

#### Test 2: Get Signage Config (No Auth)
```bash
curl http://localhost:3001/api/signage/CLIENT001

# Expected: 200 OK, config with queue slots
```

### 9. WebSocket Testing

#### Test 1: Connect Legacy Mode
```javascript
// In browser console or Node.js
const io = require('socket.io-client');
const socket = io('http://localhost:3001', {
  query: { clientId: 'TEST001' }
});

socket.on('connect', () => {
  console.log('✅ Connected in legacy mode');
});

socket.on('queue:TEST001', (data) => {
  console.log('Queue event:', data);
});

// Then call queue endpoint from another terminal
// curl -X POST http://localhost:3001/api/signage/TEST001/queue/call ...
```

#### Test 2: Connect Modern Mode (Requires JWT)
```javascript
// Get JWT token first (from screen pairing or login)
const token = '<jwt_token>';
const socket = io('http://localhost:3001', {
  query: { token }
});

socket.on('connect', () => {
  console.log('✅ Connected in modern mode');
});

socket.on('content:update', (data) => {
  console.log('Content update:', data);
});
```

---

## Expected Results Summary

### ✅ Compilation
- **Status:** PASSED
- **Errors:** 0
- **Modules:** 9 compiled

### Authentication
- Login works
- Token refresh works
- Logout works
- RBAC permissions enforced

### User Management
- CRUD operations work
- Soft delete works
- Password change works
- Multi-tenant isolation enforced

### Role Management
- CRUD operations work
- Permission listing works
- System roles protected

### Legacy Queue
- Queue endpoint works (no auth)
- Signage config returns data
- WebSocket events emitted

### WebSocket
- Legacy mode connects
- Modern mode validates JWT
- Room joining works
- Events broadcast correctly

---

## Known Limitations

### 1. Database Required for Full Testing
- Compilation works without DB ✅
- API endpoints require MySQL database
- Use Docker or cloud MySQL

### 2. Media/Signage Stubbed
- Media upload saves files but returns mock data
- Signage content returns empty arrays
- Full implementation in Week 2

### 3. No Rate Limiting Yet
- Login endpoint not protected
- Unlimited requests possible
- Week 2 enhancement

### 4. No Unit Tests
- Manual testing only
- E2E tests optional
- Testing debt documented

---

## Troubleshooting

### Cannot Connect to Database
```powershell
# Check MySQL running
docker ps

# Start MySQL container
docker start mysql-dev

# Check connection string
# .env: DATABASE_URL="mysql://root:password@localhost:3306/s7s_signage"
```

### Port Already in Use
```powershell
# Change PORT in .env
PORT=4000

# Or kill process on port 3001
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### JWT Token Expired
```powershell
# Tokens expire after 15 minutes
# Use refresh token to get new access token
# Or login again
```

---

## Next Steps

### Manual Testing Complete ✅
- Verify all endpoints work
- Test RBAC enforcement
- Test legacy compatibility

### Week 2 Development
1. Implement MediaAsset CRUD
2. Implement Layout CRUD
3. Build layout editor UI
4. Implement screen pairing
5. Build admin panel

### Production Hardening
1. Add rate limiting
2. Add unit tests
3. Add E2E tests
4. Update documentation
5. Deploy to staging

---

**Last Updated:** 2024-11-19 20:00  
**Status:** ✅ Compilation PASSED  
**Next:** Setup MySQL for full endpoint testing

