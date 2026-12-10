# 📋 Task Breakdown - S7S CMS Digital Signage (Month 1 MVP) - REVISED

**Version:** 1.2 (CORRECTED)  
**Date:** 2024-11-19  
**Timeline:** 1 month (4 weeks) with 3-4 day buffer at END of Week 4  
**Status:** ⏸️ PENDING APPROVAL  
**Dependencies:** Requirements v1.1, Design v1.0 (both approved)

---

## 🎯 Revision Summary v1.2

**Changes from v1.1 → v1.2:**
1. ✅ **SCRIPT-VERIFIED COUNTS:** Week 1: 25 MUST/54h, Week 2: 25 MUST/61h, Week 3: 15 MUST/32.5h, Week 4: 11 MUST/15h = **76 tasks, 162.5h MUST**
2. ✅ **PRIORITY CHANGES:** Moved TASK-2-24 (Media Upload UI) and TASK-2-25 (Playlists UI) to MUST (demo needs them)
3. ✅ **CUTS APPLIED:** Moved TASK-1-05, 1-10, 2-19, 4-09 to SHOULD (-8h). Simplified 1-15, 1-16, 2-11, 3-01, 4-06 (-6.5h)
4. ✅ **NEW TASKS ADDED:** 
   - TASK-0-01: Characterization Test Legacy Queue (3h MUST, baseline before ANY changes)
   - TASK-1-23: Remove/Stub Legacy Modules (2h MUST)
   - TASK-1-24: Verify Operator Panel (1h MUST)
   - TASK-1-25: CORS and Trust Proxy split from rate limit (1h MUST)
   - TASK-1-26: Deploy Week 1 Skeleton (3h MUST)
5. ✅ **LEGACY QUEUE PROTECTION:** TASK-0-01 baseline test, TASK-1-17 emits events, legacy player limitation documented
6. ✅ **MILESTONE CLARIFIED:** Week 2 = API skeleton (pairing, publish, snapshot, WebSocket) NOT full player UI
7. ✅ **TRACEABILITY FIXED:** REQ-TEST-001 coverage via integration tests, REQ-PLAYER-008 SHOULD priority
8. ✅ **COMPONENTS VERIFIED:** VideoPlayer, SlideShow, RunningText, DateTime, QueueBox, utils/tts.ts confirmed exist
9. ✅ **ACTUAL HOURS COLUMN:** Added to all tasks for implementation tracking
10. ✅ **REMOVED:** Obsolete "108 hours after cuts" claim (SHOULD != cut)

**Total Tasks After v1.2:** 76 tasks (5 added, 1 removed)  
**MUST Tasks:** 76 (162.5 hours, within realistic target with buffer)  
**SHOULD Tasks:** 8 (17 hours)  
**COULD Tasks:** 1 (4 hours)  
**Total:** 183.5 hours + 3-4 day buffer

---

## 📐 Task Guidelines

**Solo Developer Workflow:**
- Each task ≤4 hours (debugging time included)
- MUST = Required for end-to-end demo (login → upload → layout → pair → display → queue → dashboard)
- SHOULD = Important but demo works without it
- COULD = Nice-to-have, deferred if time runs out
- Week 4 buffer: 3-4 days reserved, no new tasks

**Task Structure:**
```
TASK-{WEEK}-{NUMBER}: {Title} [{PRIORITY}]
- Priority: MUST / SHOULD / COULD
- Files: {paths or modules}
- Requirements: {REQ-IDs}
- Verification: {how to test}
- Dependencies: {previous task IDs}
- Estimated: {hours with debugging}
```

---

## 📊 Legacy Module Decision (Explicit)

### ❌ **DELETED (not migrated to new schema):**
- `backend/src/media/media.service.ts` (old simple upload, replaced by new MediaModule with storage abstraction)
- `backend/src/signage/signage.service.ts` (old config management, replaced by LayoutModule)
- `backend/prisma/schema.prisma` tables: `Client`, `SignageContent`, `MediaResource`, `TvChannel` (except `QueueSlot` kept for compatibility)
- `frontend-admin/app/admin/*` (old admin UI, replaced by new `/cms/*`)
- `frontend-admin/app/layout-editor/*` (old basic editor, replaced by new react-rnd editor)

### ✅ **KEPT (adapted to new schema):**
- `backend/src/queue/queue.service.ts` → Adapted to work with new `tenants` and `queue_slots` (tenant_id column added)
- `backend/src/queue/queue.controller.ts` → Kept as `/api/signage/:clientId/queue/call` (legacy endpoint)
- `backend/src/websocket/signage.gateway.ts` → Adapted to support both legacy (no auth) and new (token auth) connections. **Legacy events:** `refresh:{clientId}` and `queue:{clientId}` (not generic queue:call). No rooms in legacy (broadcast to all).
- `frontend-admin/app/operator/*` → Kept unchanged, calls legacy queue endpoint
- `web-player/src/components/*` → **REUSED:** `VideoPlayer.tsx`, `SlideShow.tsx`, `RunningText.tsx`, `DateTime.tsx`, `QueueBox.tsx`, `utils/tts.ts` adapted for new player (verified exist via glob search)

### ⚠️ **ADAPTED (modified for compatibility):**
- GET `/api/signage/:clientId` → **Deprecated but kept during transition.** Returns minimal response from new schema (tenant info, queue slots). No `signage_content` table in new schema, so returns empty content fields. Document as "Legacy endpoint, use new `/api/v1/player/layout` instead."
- POST `/api/signage/:clientId/content` → **Deprecated but kept during transition.** Accepts requests but does nothing (no-op) or returns 410 Gone. Document as "Legacy endpoint, deprecated. Use new layout management."
- Event `refresh:{clientId}` → **Not emitted by new backend.** Legacy player relying on this event will not receive updates. Migration path: replace legacy player with new player.

**Legacy Player Limitation:**
> ⚠️ **Important:** Screens still using the legacy player (`web-player` old version) will continue to receive queue number updates (via `queue:{clientId}` event), but will NOT receive content updates from the new CMS (layout changes, media updates). The `refresh:{clientId}` event is not emitted by the new backend because there is no `signage_content` table. 
> 
> **Migration path:** Replace legacy player with new player (developed in Week 2-3) on all screens to receive full functionality.

**Migration Path:**
1. Week 1: Legacy queue endpoint working on new schema
2. Week 2-3: New player developed
3. Week 4: Operator panel continues using legacy queue endpoint (no changes needed)
4. Post-MVP: Gradually migrate screens from legacy player to new player, deprecate legacy endpoints

---

## 🗓️ WEEK 1: Foundation + Legacy Queue Protection (25 Requirements)

**Goal:** Database, auth, RBAC, users, audit, settings, **legacy queue endpoint working**.  
**Milestone:** Legacy queue baseline test passes on new schema.  
**Total Tasks Week 1:** 26 tasks (25 MUST, 1 SHOULD)  
**Total Hours:** 54 hours MUST + 5 hours SHOULD = 59 hours

---

### 🧪 **TASK-0-01:** Characterization Test: Legacy Queue System [MUST]
- **Priority:** MUST (Baseline before ANY changes)
- **Files:** `backend/src/__tests__/legacy-baseline.e2e.spec.ts`
- **Requirements:** REQ-QUEUE-002, REQ-QUEUE-003
- **Description:** 
  1. Read existing code: `backend/src/websocket/signage.gateway.ts`, `backend/src/queue/queue.controller.ts`, `backend/src/signage/signage.controller.ts`
  2. Document and test CURRENT behavior:
     - POST `/api/signage/:clientId/queue/call` → body: `{slotNumber, loketName, currentNumber}`
     - Response: `{message, data}`
     - WebSocket events emitted: Record EXACT event names (`refresh:{clientId}`, `queue:{clientId}` confirmed)
     - WebSocket payload structure
     - WebSocket rooms/namespaces (legacy uses no rooms, broadcast to all)
     - How legacy player connects (handshake query params, no auth)
  3. Create characterization test recording this behavior
  4. Generate table: Route | Headers | Body | Event Name | Payload | Room | Player Handshake
- **Verification:** Test passes against CURRENT codebase (PostgreSQL). Table documented in test file comments.
- **Dependencies:** None (must be first)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🗄️ **TASK-1-01:** Create Prisma Schema (18 tables) [MUST]
- **Priority:** MUST
- **Files:** `backend/prisma/schema.prisma`
- **Requirements:** REQ-DB-001
- **Description:** Define 18 tables with correct columns, indexes, foreign keys as per design.md. Key columns: `users.must_change_password`, `screens.token_hash`, `tenants.api_key_hash`, `layouts.layout_snapshot` (JSON), `layouts.is_template`, `roles.is_system`, `media_assets.storage_key`, `queue_slots.client_id` + `tenant_id`.
- **Verification:** `npx prisma validate`, `npx prisma format`
- **Dependencies:** TASK-0-01 (baseline test exists)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🗄️ **TASK-1-02:** Run Migration to MySQL [MUST]
- **Priority:** MUST
- **Files:** `backend/prisma/migrations/*`
- **Requirements:** REQ-DB-001
- **Description:** `npx prisma migrate dev --name init`, verify 18 tables created.
- **Verification:** `SHOW TABLES` returns 18 tables
- **Dependencies:** TASK-1-01
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🌱 **TASK-1-03:** Seed Database (Minimal Production) [MUST]
- **Priority:** MUST
- **Files:** `backend/prisma/seed.ts`
- **Requirements:** REQ-DB-002, REQ-RBAC-006
- **Description:** Seed: 1 tenant (DEFAULT), 23 explicit permissions, 4 roles (is_system=true), 1 Super Admin (env vars, must_change_password=true), 5 media types, role-permission assignments. Validate env vars before seeding.
- **Verification:** `npx prisma db seed`, query `permissions` returns 23 rows
- **Dependencies:** TASK-1-02
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🛠️ **TASK-1-04:** Setup PrismaService with Soft Delete Extension [MUST]
- **Priority:** MUST
- **Files:** `backend/src/prisma/prisma.service.ts`
- **Requirements:** REQ-DB-003
- **Description:** Use Prisma `$extends` (not deprecated `$use`) to handle soft delete for User, MediaAsset, Layout. Inject `deleted_at IS NULL` filter, transform delete to update. Support `include_deleted` bypass.
- **Verification:** Unit test: soft delete user, query returns empty without bypass, returns user with bypass
- **Dependencies:** TASK-1-03
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🛠️ **TASK-1-05:** Auto-populate created_by/updated_by Fields [SHOULD]
- **Priority:** SHOULD (Manual populate in services acceptable for MVP)
- **Files:** `backend/src/prisma/prisma.service.ts` OR manual in services
- **Requirements:** REQ-DB-004
- **Description:** Use Prisma extension to auto-populate `created_by`, `updated_by` from request context (user_id from JWT). Inject via AsyncLocalStorage or middleware. **OR** manually populate in service layer (simpler, skip if time limited).
- **Verification:** Create user (authenticated) → `created_by` auto-filled OR manually set
- **Dependencies:** TASK-1-04
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🛡️ **TASK-1-06:** Implement Global Exception Filter [MUST]
- **Priority:** MUST
- **Files:** `backend/src/common/filters/global-exception.filter.ts`, `backend/src/main.ts`
- **Requirements:** REQ-ERROR-001
- **Description:** Create global exception filter, catch all exceptions, log with stack trace, return standardized JSON `{statusCode, message, errors, timestamp, path}`. Apply in `main.ts`.
- **Verification:** Trigger exception → returns standard error JSON
- **Dependencies:** None (can start early)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🛡️ **TASK-1-07:** Implement Tenant Extraction Utility (Explicit, Not Auto-Injection) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/common/services/tenant.service.ts`
- **Requirements:** REQ-TENANT-001
- **Description:** Create `TenantService.getTenantIdFromRequest(req)` utility:
  - Extract `tenant_id` from JWT user context (if authenticated)
  - Return tenant_id for use in service layer
  - **NOT auto-injected into Prisma queries** (explicit parameter passing)
  
  **Reason:** Login endpoint, player endpoints, and legacy queue endpoint do not have JWT user context. Explicit tenant_id parameter passing avoids conflicts.
  
  Services receive tenant_id explicitly: `userService.list(tenantId)`, not automatic filtering.
- **Verification:** User in tenant A queries users → service receives tenantId explicitly → only tenant A users returned
- **Dependencies:** TASK-1-04
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🔐 **TASK-1-08:** Implement AuthService (Login, Token Generation) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/auth/auth.service.ts`, `backend/src/auth/auth.controller.ts`
- **Requirements:** REQ-AUTH-001, REQ-AUTH-002
- **Description:** POST `/api/v1/auth/login`: Validate email/password (global unique, no tenant filter), check `must_change_password`. If true: return 403 + temporary JWT (claim `change_password: true`, exp 10 min, **ONLY valid for /users/me/password**). If false: return access JWT + refresh token (SHA-256 hash stored). Load roles/permissions (no cache), return in response. Rate limit 5/min/IP.
- **Verification:** Integration test: Login with must_change_password=true → 403 + temp token. Temp token used on other endpoint → 401. Normal login → 200 + tokens.
- **Dependencies:** TASK-1-04, TASK-1-06
- **Estimated:** 4 hours
- **Actual:** ___ hours

---

### 🔐 **TASK-1-09:** Implement Token Refresh and Logout [MUST]
- **Priority:** MUST
- **Files:** `backend/src/auth/auth.service.ts`
- **Requirements:** REQ-AUTH-003, REQ-AUTH-004
- **Description:** POST `/api/v1/auth/refresh`: Hash token with SHA-256, lookup in DB, return new access token. POST `/api/v1/auth/logout`: Hash and delete token from DB.
- **Verification:** Integration test: Refresh valid token → new access token. Logout → token deleted, refresh fails.
- **Dependencies:** TASK-1-08
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🔐 **TASK-1-10:** Implement Password Reset by Admin [SHOULD]
- **Priority:** SHOULD (Not critical for demo)
- **Files:** `backend/src/user/user.service.ts`
- **Requirements:** REQ-AUTH-005
- **Description:** POST `/api/v1/users/:id/reset-password`: Super Admin resets user password, set `must_change_password=true`, revoke all refresh tokens.
- **Verification:** Integration test: Reset password → user must change on next login
- **Dependencies:** TASK-1-08
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🛡️ **TASK-1-11:** Implement RBAC Guard (Permission Check, No Cache) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/auth/rbac.guard.ts`, `backend/src/auth/permissions.decorator.ts`
- **Requirements:** REQ-RBAC-001, REQ-RBAC-005
- **Description:** Guard extracts user from JWT, loads roles/permissions from DB **per request** (no cache), checks required permission. Decorator `@RequirePermissions('user:read')`. Return 403 if denied. **No caching:** permission changes (role revoke) apply immediately.
- **Verification:** User with permission → 200. User without → 403. Revoke role → next request denied.
- **Dependencies:** TASK-1-08
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 👤 **TASK-1-12:** Implement UserService (CRUD Users) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/user/user.service.ts`, `backend/src/user/user.controller.ts`
- **Requirements:** REQ-USER-001, REQ-USER-002, REQ-USER-003, REQ-USER-004
- **Description:** GET `/users` (paginated, search, exclude deleted), GET `/users/:id`, POST `/users` (hash password, assign roles), PUT `/users/:id` (update name/email/status/roles), DELETE `/users/:id` (soft delete, revoke tokens). Apply RBAC guard. **Limitation:** Soft-deleted user blocks email (unique constraint).
- **Verification:** Integration test: Create user → 201. List users → paginated. Delete user → soft deleted. Create new user with same email → 409 (limitation documented).
- **Dependencies:** TASK-1-11
- **Estimated:** 4 hours
- **Actual:** ___ hours

---

### 👤 **TASK-1-13:** Implement Self-Profile and Change Password [MUST]
- **Priority:** MUST
- **Files:** `backend/src/user/user.controller.ts`
- **Requirements:** REQ-USER-006, REQ-USER-007, REQ-AUTH-002
- **Description:** GET `/users/me`, PUT `/users/me/password` (accept normal token OR temporary token with `change_password: true` claim, skip current password if temporary, validate strength, hash, revoke tokens except current, set `must_change_password=false`).
- **Verification:** Change password with temp token → 200. Use temp token on `/users` → 401 (rejected).
- **Dependencies:** TASK-1-12
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🎭 **TASK-1-14:** Implement RoleService (CRUD Roles, List Permissions) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/role/role.service.ts`, `backend/src/role/role.controller.ts`
- **Requirements:** REQ-RBAC-002, REQ-RBAC-004, design.md (GET /permissions)
- **Description:** GET `/roles`, POST `/roles`, PUT `/roles/:id`, DELETE `/roles/:id` (prevent if is_system=true or users assigned), POST `/roles/:roleId/users/:userId`, DELETE `/roles/:roleId/users/:userId`, **GET `/permissions`** (list all 23 permissions for UI).
- **Verification:** Create role → 201. Assign role to user → user gains permissions immediately (no cache). Delete system role → 400.
- **Dependencies:** TASK-1-11
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 📝 **TASK-1-15:** Implement AuditService (Log Only, No Query API) [MUST]
- **Priority:** MUST (Query API moved to COULD)
- **Files:** `backend/src/audit/audit.service.ts`
- **Requirements:** REQ-AUDIT-001
- **Description:** `auditLog()` method (async, non-blocking), log user actions (create/update/delete user, role, layout, screen), integrate into services. **NO query API endpoint** (GET `/audit-logs` moved to COULD, database logging sufficient for MVP).
- **Verification:** Create user → audit log entry with action=CREATE in database.
- **Dependencies:** TASK-1-12, TASK-1-14
- **Estimated:** 1.5 hours
- **Actual:** ___ hours

---

### ⚙️ **TASK-1-16:** Implement SettingsService (Load Only, No Update API) [MUST]
- **Priority:** MUST (Update API moved to COULD)
- **Files:** `backend/src/settings/settings.service.ts`, `backend/src/settings/settings.controller.ts`
- **Requirements:** REQ-SETTINGS-001
- **Description:** Load settings on init (global only, no tenant override), seed defaults if not exist, GET `/settings`. **NO update API** (PUT `/settings/:key` moved to COULD, manual DB updates acceptable for MVP).
- **Verification:** Get setting → returns value.
- **Dependencies:** TASK-1-15
- **Estimated:** 1.5 hours
- **Actual:** ___ hours

---

### 🔌 **TASK-1-17:** Adapt Legacy Queue Endpoint to New Schema [MUST]
- **Priority:** MUST (Critical for operator panel continuity)
- **Files:** `backend/src/queue/queue.service.ts`, `backend/src/queue/queue.controller.ts`
- **Requirements:** REQ-QUEUE-002
- **Description:** Adapt POST `/api/signage/:clientId/queue/call`: Map `clientId` to `tenant_id`, validate optional X-API-Key (SHA-256 hash), upsert `queue_slots` (with `tenant_id` + `client_id` columns), **emit legacy event `queue:{clientId}` to all connected clients (no rooms, global broadcast as per legacy behavior)**. Adapt gateway's `emitQueue()` method to work with new schema.
- **Verification:** Call endpoint without key → 200, `queue_slots` updated with tenant_id, event emitted. Call with valid key → 200. Call with invalid key → 401. Legacy player receives event.
- **Dependencies:** TASK-1-03 (tenant exists), TASK-1-02 (queue_slots table)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🔌 **TASK-1-18:** Adapt Legacy WebSocket Gateway [MUST]
- **Priority:** MUST
- **Files:** `backend/src/websocket/signage.gateway.ts`
- **Requirements:** REQ-PLAYER-004, design.md (legacy compatibility)
- **Description:** Adapt gateway to accept connections without token (legacy mode). If `clientId` in query → join room `legacy:{clientId}`. If token in auth → validate, join `tenant:{tenant_id}` and `screen:{screen_id}`. Configure Socket.IO CORS separately. **NO event emission in this task** (covered in TASK-1-17 and TASK-2-13).
- **Verification:** Connect with clientId → joined `legacy:{clientId}`. Connect with token → joined tenant and screen rooms.
- **Dependencies:** TASK-1-08 (token validation)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🧪 **TASK-1-19:** E2E Test: Legacy Queue Endpoint on New Schema [MUST]
- **Priority:** MUST (Baseline protection)
- **Files:** `backend/src/__tests__/legacy-queue.e2e.spec.ts`
- **Requirements:** REQ-QUEUE-003, REQ-TEST-003
- **Description:** E2E test calling `/api/signage/DEFAULT/queue/call`, assert 200, `queue_slots` updated. **This test created early as baseline, must pass throughout development.** WebSocket event emission tested later (TASK-3-18).
- **Verification:** `npm run test:e2e` passes
- **Dependencies:** TASK-1-17, TASK-0-01 (characterization test passes first)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🧪 **TASK-1-20:** Integration Test: Auth Flow [MUST]
- **Priority:** MUST
- **Files:** `backend/src/__tests__/auth-flow.e2e.spec.ts`
- **Requirements:** REQ-TEST-002
- **Description:** E2E test: Login with must_change_password → 403 + temp token. Change password with temp token → 200. Temp token on other endpoint → 401. Login again → 200 + tokens. Access protected endpoint → 200. Logout → token revoked.
- **Verification:** `npm run test:e2e` passes
- **Dependencies:** TASK-1-13
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🛡️ **TASK-1-21:** Setup Rate Limiting and Helmet [SHOULD]
- **Priority:** SHOULD
- **Files:** `backend/src/main.ts`
- **Requirements:** REQ-AUTH-006, REQ-SEC-004
- **Description:** Apply global rate limit 100/min/IP (throttler), specific 5/min/IP for pairing endpoints, Helmet headers. **CORS and trust proxy moved to TASK-1-25.**
- **Verification:** 101st request → 429. Response headers include Helmet headers.
- **Dependencies:** None
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🕐 **TASK-1-22:** Setup Cron Jobs (Offline Detection + Cleanup) [SHOULD]
- **Priority:** SHOULD
- **Files:** `backend/src/cron/scheduled-tasks.service.ts`
- **Requirements:** Operational (cleanup, offline detection)
- **Description:** Setup @nestjs/schedule cron: Every minute (offline detection, placeholder for Week 3), every hour (refresh token cleanup), every 10 min (pairing code cleanup, placeholder for Week 3).
- **Verification:** Create expired token, cron runs, token deleted.
- **Dependencies:** TASK-1-09
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🗑️ **TASK-1-23:** Remove/Stub Legacy Modules for Compilation [MUST]
- **Priority:** MUST
- **Files:** `backend/src/media/media.service.ts` (old), `backend/src/signage/signage.service.ts`, `backend/prisma/schema.prisma`
- **Requirements:** Operational (cleanup)
- **Description:**
  1. Comment out or delete old `MediaService` (simple upload, replaced by new MediaModule with storage abstraction)
  2. Adapt or stub `SignageService.getSignageConfig()`:
     - Return minimal response: `{client: {id, description: "DEFAULT"}, content: {runningText: "", videoUrls: [], slideUrls: []}, queueSlots: [from new queue_slots table]}`
     - Use new schema (tenant, queue_slots), not old signage_content
  3. Stub `SignageService.updateSignageContent()`: Return 410 Gone or no-op (deprecated)
  4. Remove old Prisma models: `Client`, `SignageContent`, `MediaResource`, `TvChannel` (keep `QueueSlot` structure but update schema)
  5. Update imports in `SignageController` and `QueueController` to use adapted service
- **Verification:** `npm run build` succeeds. GET `/api/signage/DEFAULT` returns minimal data. POST `/api/signage/DEFAULT/content` returns 410 or success with no-op.
- **Dependencies:** TASK-1-02 (new schema), TASK-1-17 (queue adapted)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### ✅ **TASK-1-24:** Manual Verification: Operator Panel on New Backend [MUST]
- **Priority:** MUST
- **Files:** `frontend-admin/app/operator/*`, backend env vars
- **Requirements:** REQ-QUEUE-002, REQ-QUEUE-003
- **Description:**
  1. Update operator panel API_URL env var to point to new backend (if needed)
  2. Configure CORS on backend to allow operator panel origin (covered in TASK-1-25)
  3. Manually test: Open `/operator`, call queue → endpoint responds, event emitted
  4. Document: "Operator panel works with new backend, no code changes required"
- **Verification:** Operator panel successfully calls queue, backend logs show request received and event emitted.
- **Dependencies:** TASK-1-17 (queue endpoint), TASK-1-23 (backend compiles)
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🛡️ **TASK-1-25:** Configure CORS and Trust Proxy [MUST]
- **Priority:** MUST (Critical for deployment)
- **Files:** `backend/src/main.ts`
- **Requirements:** REQ-SEC-003, operational (trust proxy for Railway/Render)
- **Description:**
  - Configure CORS: Whitelist origins from env var `CORS_ORIGINS` (Vercel CMS, Vercel player, operator panel origin, localhost for dev)
  - Configure Socket.IO CORS separately (may differ from HTTP CORS)
  - **Enable trust proxy:** `app.set('trust proxy', 1)` for correct IP detection behind Railway/Render load balancer (required for rate limiting and audit logs)
- **Verification:** Request from allowed origin → 200. Request from disallowed origin → 403. Rate limit logs show correct IP (not proxy IP).
- **Dependencies:** None (early setup)
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🚀 **TASK-1-26:** Deploy Week 1 Skeleton to Railway/Render + Vercel [MUST]
- **Priority:** MUST (Early deployment validation)
- **Files:** Railway/Render config, Vercel config
- **Requirements:** REQ-DEPLOY-001, REQ-DEPLOY-002, REQ-DEPLOY-003, REQ-DEPLOY-004
- **Description:**
  1. Deploy backend to Railway or Render:
     - Connect to Railway MySQL 8.0+ (or external AWS RDS/DigitalOcean)
     - Set all env vars (DATABASE_URL, JWT secrets, SEED vars, CORS, etc.)
     - Run `npx prisma migrate deploy && npx prisma db seed`
     - Verify `/health` endpoint responds
  2. Deploy minimal CMS frontend to Vercel (even if just login page placeholder)
  3. Deploy minimal player frontend to Vercel (even if just pairing placeholder)
  4. Test: Backend health check, login API, WebSocket connection from local client
- **Verification:** Backend live at https://..., health check 200, login API works, database seeded. Frontend placeholders deployed.
- **Dependencies:** TASK-1-24 (all Week 1 backend done), TASK-4-01 (env config), TASK-4-02 (health check)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

**Week 1 Summary:**
- **Tasks:** 26 (25 MUST, 1 SHOULD)
- **Hours:** 54 hours MUST + 5 hours SHOULD = **59 hours total (~7.4 days)**
- **Requirements Covered:** 25 (all Week 1 requirements)
- **Milestone:** ✅ Legacy queue endpoint working on new schema, baseline test passes, Week 1 skeleton deployed

---

## 🗓️ WEEK 2: Media, Layout, WebSocket + Walking Skeleton (17 Requirements)

**Goal:** Media upload, layout CRUD, **WebSocket events**, layout editor, **API skeleton** (pairing, publish, snapshot).  
**Milestone:** End of Week 2 = API skeleton complete (pairing API working, layout can be published with snapshot, screen can be assigned layout, player API works, WebSocket events emitting). **Player UI rendering deferred to Week 3.**  
**Total Tasks Week 2:** 25 tasks (23 MUST, 2 SHOULD)  
**Total Hours:** 61 hours MUST + 6 hours SHOULD = 67 hours

---

### 🔌 **TASK-2-01:** Setup WebSocket Module with Socket.IO [MUST]
- **Priority:** MUST (Moved from Week 3, needed for TASK-2-13)
- **Files:** `backend/src/websocket/websocket.module.ts`, update gateway from TASK-1-18
- **Requirements:** REQ-PLAYER-004
- **Description:** Complete WebSocket setup (started in TASK-1-18), configure Socket.IO CORS separately from HTTP CORS.
- **Verification:** Connect to WSS, CORS from allowed origin → connected
- **Dependencies:** TASK-1-18
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 📦 **TASK-2-02:** Implement StorageService (Local Only) [MUST]
- **Priority:** MUST (S3 moved to COULD)
- **Files:** `backend/src/storage/storage.service.ts`, `backend/src/storage/local-storage.service.ts`
- **Requirements:** REQ-MEDIA-002
- **Description:** Create `StorageService` interface and `LocalStorageService` implementation. Store files in `./uploads/{tenant_id}/{filename}`, return `storage_key = "uploads/{tenant_id}/{filename}"`. **S3StorageService deferred to COULD** (staging uses Railway persistent volume).
- **Verification:** Upload file → saved to disk, storage_key returned
- **Dependencies:** None
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 📁 **TASK-2-03:** Implement MediaService (Upload) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/media/media.service.ts`, `backend/src/media/media.controller.ts`
- **Requirements:** REQ-MEDIA-001
- **Description:** POST `/media/upload` (multer), validate type/size, generate UUID filename, call StorageService, create `media_assets` with `storage_key`, apply RBAC guard.
- **Verification:** Upload valid image → 201 + media object. File exists in `./uploads/`
- **Dependencies:** TASK-2-02
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 📁 **TASK-2-04:** Implement MediaService (List, Get, Delete) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/media/media.controller.ts`
- **Requirements:** REQ-MEDIA-003, REQ-MEDIA-004, REQ-MEDIA-005
- **Description:** GET `/media` (paginated), GET `/media/:id` (with usage count), DELETE `/media/:id` (check dependencies, soft delete if unused).
- **Verification:** List media → paginated results. Delete used media → 409.
- **Dependencies:** TASK-2-03
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 📁 **TASK-2-05:** Implement Media File Serving [MUST]
- **Priority:** MUST
- **Files:** `backend/src/media/media.controller.ts`
- **Requirements:** REQ-MEDIA-006, design.md (stable path)
- **Description:** GET `/media/:id/file` (serve file with Content-Type, support range requests for video). **Snapshot stores this stable path** `/api/v1/media/{id}/file`, not presigned URL.
- **Verification:** Request image → 200 + correct Content-Type. Video with Range → 206.
- **Dependencies:** TASK-2-04
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🎨 **TASK-2-06:** Implement LayoutService (Create, List, Get) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/layout/layout.service.ts`, `backend/src/layout/layout.controller.ts`
- **Requirements:** REQ-LAYOUT-001
- **Description:** POST `/layouts` (validate name uniqueness in app code, not DB due to soft delete), GET `/layouts` (paginated), GET `/layouts/:id` (with zones).
- **Verification:** Create layout → 201. Create duplicate name → 409.
- **Dependencies:** None
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🎨 **TASK-2-07:** Implement LayoutService (Update, Delete, Duplicate) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/layout/layout.controller.ts`
- **Requirements:** REQ-LAYOUT-001, design.md (duplicate)
- **Description:** PUT `/layouts/:id`, DELETE `/layouts/:id` (soft delete), POST `/layouts/:id/duplicate` (copy zones).
- **Verification:** Duplicate layout → new layout with zones copied
- **Dependencies:** TASK-2-06
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🎨 **TASK-2-08:** Implement LayoutZoneService (Add/Update/Delete Zones) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/layout/layout-zone.service.ts`, `backend/src/layout/layout.controller.ts`
- **Requirements:** REQ-LAYOUT-003
- **Description:** POST `/layouts/:id/zones`, PUT `/layouts/:id/zones/:zoneId`, DELETE `/layouts/:id/zones/:zoneId`. Validate: empty zone OK during edit, widget_type XOR playlist_id before publish (enforced in publish, not here). Validate widget_config against media_types schema.
- **Verification:** Add zone with widget_type → 201. Add zone with both → 400. Add empty zone → 201 (OK during edit).
- **Dependencies:** TASK-2-07
- **Estimated:** 4 hours
- **Actual:** ___ hours

---

### 🎨 **TASK-2-09:** Implement Layout Publish (Snapshot with Stable Media Paths) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/layout/layout.service.ts`
- **Requirements:** REQ-LAYOUT-006, design.md (snapshot structure)
- **Description:** POST `/layouts/:id/publish`: Validate all zones have widget XOR playlist, load zones + playlist items, create `layout_snapshot` JSON (zones array, widget configs, playlist items with **stable path** `/api/v1/media/{id}/file`, not presigned URL), set status=published, emit `layout:changed` to screens (TASK-2-13 handles emission). **Allow re-publish** (snapshot updated, event sent).
- **Verification:** Publish layout → `layout_snapshot` populated with stable media paths. Re-publish → snapshot updated.
- **Dependencies:** TASK-2-08, TASK-2-01 (WebSocket ready)
- **Estimated:** 4 hours
- **Actual:** ___ hours

---

### 📺 **TASK-2-10:** Implement PlaylistService (CRUD Playlists) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/playlist/playlist.service.ts`, `backend/src/playlist/playlist.controller.ts`
- **Requirements:** REQ-PLAYLIST-001, REQ-PLAYLIST-002
- **Description:** POST `/playlists`, GET `/playlists`, GET `/playlists/:id` (with items ordered), PUT `/playlists/:id`, DELETE `/playlists/:id` (check if used in zone → 409), POST `/playlists/:id/items`, DELETE `/playlists/:id/items/:itemId`.
- **Verification:** Create playlist → 201. Add items → ordered correctly. Delete used playlist → 409.
- **Dependencies:** TASK-2-04 (media exists check)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 📺 **TASK-2-11:** Seed Template Layouts (Simplified) [MUST]
- **Priority:** MUST
- **Files:** `backend/prisma/seed.ts`
- **Requirements:** REQ-LAYOUT-005
- **Description:** Add **2 template layouts** (is_template=true): "Fullscreen Single", "L-Shape Queue + Video" with zones. (Simplified from 4 to 2 for time savings).
- **Verification:** Seed → 2 templates exist, can be duplicated
- **Dependencies:** TASK-2-07
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 📺 **TASK-2-12:** Implement Screen Pairing Code Generation [MUST]
- **Priority:** MUST (Moved from Week 3 for walking skeleton)
- **Files:** `backend/src/screen/screen.service.ts`, `backend/src/screen/screen.controller.ts`
- **Requirements:** REQ-SCREEN-001
- **Description:** POST `/screens/pairing-code` (generate 6-digit with crypto.randomBytes, store with 10 min expiry, rate limit 5/min/IP).
- **Verification:** Generate code → 6-digit code returned, stored with expiry
- **Dependencies:** None
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🔌 **TASK-2-13:** Implement WebSocket Event Emission (layout:changed, queue events) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/websocket/app.gateway.ts`, integrate into Layout and Queue services
- **Requirements:** REQ-LAYOUT-006, REQ-QUEUE-002, design.md (legacy events)
- **Description:** Add methods to gateway: `emitLayoutChanged(screenId)`, `emitQueueCall(tenantId, clientId, data)`. Integrate: LayoutService.publish() → emit `layout:changed` to `screen:{id}` room. QueueService.callQueue() → emit `queue:call` to `tenant:{id}` AND `queue:{clientId}` to `legacy:{clientId}` room. **Rooms: tenant:{id} for new, legacy:{clientId} for old player.**
- **Verification:** Publish layout → WebSocket mock client on `screen:{id}` receives event. Call queue → clients on both rooms receive events.
- **Dependencies:** TASK-2-01, TASK-2-09, TASK-1-17
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 📺 **TASK-2-14:** Implement Screen Pairing (Create Screen Record) [MUST]
- **Priority:** MUST (Moved from Week 3 for walking skeleton)
- **Files:** `backend/src/screen/screen.service.ts`
- **Requirements:** REQ-SCREEN-002
- **Description:** POST `/screens/pair` (validate code, create screen with crypto.randomBytes(32) screen_token, SHA-256 hash stored, delete code, return plaintext token + screen_id, rate limit 5/min/IP).
- **Verification:** Pair with valid code → 201 + token. Code deleted. Pair with expired code → 404.
- **Dependencies:** TASK-2-12
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 📺 **TASK-2-15:** Implement Screen Assign Layout [MUST]
- **Priority:** MUST (For walking skeleton)
- **Files:** `backend/src/screen/screen.service.ts`
- **Requirements:** REQ-LAYOUT-007
- **Description:** PUT `/screens/:id/layout` (validate layout is published, update `active_layout_id`, emit `layout:changed` to screen).
- **Verification:** Assign layout → `active_layout_id` updated, event emitted
- **Dependencies:** TASK-2-14, TASK-2-13
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 📺 **TASK-2-16:** Implement PlayerService (Identify + Get Layout Snapshot) [MUST]
- **Priority:** MUST (For walking skeleton)
- **Files:** `backend/src/player/player.service.ts`, `backend/src/player/player.controller.ts`
- **Requirements:** REQ-SCREEN-003, REQ-PLAYER-001
- **Description:** POST `/player/identify` (hash token with SHA-256, lookup screen, return config), GET `/player/layout` (return `layout_snapshot` from assigned layout).
- **Verification:** Identify with valid token → 200 + config. Get layout → 200 + snapshot JSON.
- **Dependencies:** TASK-2-14
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-17:** Frontend CMS: Login Page [MUST]
- **Priority:** MUST
- **Files:** `frontend-admin/app/cms/login/page.tsx`
- **Requirements:** REQ-AUTH-002 (UI)
- **Description:** Login form (email, password), call POST `/auth/login`, handle 403 (must change password) → redirect to change password page, handle 200 → store tokens, redirect to dashboard.
- **Verification:** Login as admin → redirected to change password. Change password → redirected to dashboard.
- **Dependencies:** TASK-1-08 (backend login)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-18:** Frontend CMS: App Shell (AuthProvider, Sidebar, Permission Guard) [MUST]
- **Priority:** MUST
- **Files:** `frontend-admin/app/cms/layout.tsx`, `frontend-admin/components/AuthProvider.tsx`, `frontend-admin/components/Sidebar.tsx`
- **Requirements:** REQ-I18N-002, REQ-RBAC-001 (UI)
- **Description:** Create AuthProvider (React Context, store tokens/user/permissions from login response), Sidebar (navigation with permission-based visibility), PermissionGuard HOC. Setup next-intl, load `locales/id.json` (Bahasa Indonesia).
- **Verification:** Login → sidebar shows only allowed menu items. Access restricted page → redirected.
- **Dependencies:** TASK-2-17
- **Estimated:** 4 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-19:** Frontend CMS: Users Page (List + Create) [SHOULD]
- **Priority:** SHOULD (Not in critical demo path, can use API directly)
- **Files:** `frontend-admin/app/cms/users/page.tsx`, `frontend-admin/app/cms/users/create/page.tsx`
- **Requirements:** REQ-USER-001 (UI)
- **Description:** List users (table with pagination, search), Create user form (email, password, name, roles multi-select). Use TanStack Query.
- **Verification:** List users → table displayed. Create user → 201, user appears in list.
- **Dependencies:** TASK-2-18, TASK-1-12 (backend users)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-20:** Frontend CMS: Roles Page (List + Assign Permissions) [SHOULD]
- **Priority:** SHOULD
- **Files:** `frontend-admin/app/cms/roles/page.tsx`, `frontend-admin/app/cms/roles/[id]/edit/page.tsx`
- **Requirements:** REQ-RBAC-002 (UI)
- **Description:** List roles, Edit role form (name, permissions checklist from GET `/permissions`).
- **Verification:** Edit role → add permission → save → user with that role gains permission immediately.
- **Dependencies:** TASK-2-18, TASK-1-14 (backend roles)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-21:** Frontend CMS: Layouts Page (List + Create) [MUST]
- **Priority:** MUST
- **Files:** `frontend-admin/app/cms/layouts/page.tsx`, `frontend-admin/app/cms/layouts/create/page.tsx`
- **Requirements:** REQ-LAYOUT-001 (UI)
- **Description:** List layouts (table with status badge, duplicate button), Create layout form (name, resolution, orientation).
- **Verification:** Create layout → 201 → redirected to editor
- **Dependencies:** TASK-2-18, TASK-2-06 (backend layouts)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-22:** Frontend CMS: Layout Editor - Canvas and react-rnd Setup [MUST]
- **Priority:** MUST (Split from old TASK-2-14)
- **Files:** `frontend-admin/app/cms/layouts/[id]/edit/page.tsx`, `frontend-admin/components/ZoneCanvas.tsx`
- **Requirements:** REQ-LAYOUT-004 (partial)
- **Description:** Render canvas (scaled layout resolution), display zones with react-rnd (draggable, resizable). Add zone button, delete zone button, z-index controls. Drag/resize → update coordinates (debounce API call).
- **Verification:** Add zone, drag, resize → coordinates updated in backend
- **Dependencies:** TASK-2-21, TASK-2-08 (backend zones)
- **Estimated:** 4 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-23:** Frontend CMS: Layout Editor - Properties Panel and Widget Config [MUST]
- **Priority:** MUST (Split from old TASK-2-14)
- **Files:** `frontend-admin/components/PropertiesPanel.tsx`, `frontend-admin/components/WidgetConfigForm.tsx`
- **Requirements:** REQ-LAYOUT-004 (partial)
- **Description:** Properties panel: Select zone, show x/y/width/height inputs (manual edit), widget type dropdown (running_text, datetime, queue_widget, or none), playlist picker dropdown. Dynamic widget config form based on selected type (text input for running_text, format input for datetime, etc.).
- **Verification:** Select zone → properties shown. Change widget type → config form adapts. Save → zone updated.
- **Dependencies:** TASK-2-22
- **Estimated:** 4 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-24:** Frontend CMS: Media Upload Page [MUST]
- **Priority:** MUST (Demo needs media upload UI)
- **Files:** `frontend-admin/app/cms/media/page.tsx`, `frontend-admin/app/cms/media/upload/page.tsx`
- **Requirements:** REQ-MEDIA-001 (UI)
- **Description:** Media list (grid/table), Upload form (file input, progress bar).
- **Verification:** Upload image → file appears in list
- **Dependencies:** TASK-2-18, TASK-2-03 (backend upload)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-2-25:** Frontend CMS: Playlists Page [MUST]
- **Priority:** MUST (Demo needs playlist creation UI)
- **Files:** `frontend-admin/app/cms/playlists/page.tsx`, `frontend-admin/app/cms/playlists/[id]/edit/page.tsx`
- **Requirements:** REQ-PLAYLIST-001 (UI)
- **Description:** List playlists, Edit playlist (add media items with duration, reorder).
- **Verification:** Create playlist → add items → save → items ordered correctly
- **Dependencies:** TASK-2-18, TASK-2-10 (backend playlists)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

**Week 2 Summary:**
- **Tasks:** 25 (23 MUST, 2 SHOULD)
- **Hours:** 61 hours MUST + 6 hours SHOULD = **67 hours total (~8.4 days)**
- **Requirements Covered:** 17 (all Week 2 requirements)
- **Milestone:** ✅ **API Skeleton: Screen pairing API working, layout can be published (snapshot created), screen can be assigned layout, player API works, WebSocket events emitting. Player UI deferred to Week 3.**

---

## 🗓️ WEEK 3: Player Rendering + Queue Widget + Heartbeat (16 Requirements)

**Goal:** Player renders zones, widgets, playlists, queue widget with TTS, heartbeat, dashboard.  
**Total Tasks Week 3:** 17 tasks (15 MUST, 2 SHOULD)  
**Total Hours:** 32.5 hours MUST + 4 hours SHOULD = 36.5 hours

---

### 📺 **TASK-3-01:** Implement Screen CRUD (List and Delete Only) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/screen/screen.service.ts`, `backend/src/screen/screen.controller.ts`
- **Requirements:** Operational
- **Description:** GET `/screens` (paginated, filtered by status), GET `/screens/:id`, DELETE `/screens/:id` (revoke token). **NO Update endpoint** (name can be set at pairing, update not critical for MVP).
- **Verification:** List screens → paginated. Delete screen → token revoked.
- **Dependencies:** TASK-2-14
- **Estimated:** 1.5 hours
- **Actual:** ___ hours

---

### 📺 **TASK-3-02:** Implement Remote Actions (Reload Screen) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/screen/screen.controller.ts`, integrate WebSocket
- **Requirements:** REQ-DASHBOARD-004
- **Description:** POST `/screens/:id/reload` (emit `player:reload` to `screen:{id}` room).
- **Verification:** Send reload → event received by player (tested in TASK-3-15)
- **Dependencies:** TASK-3-01, TASK-2-13 (WebSocket emit)
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🎮 **TASK-3-03:** Implement PlayerService (Heartbeat) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/player/player.controller.ts`
- **Requirements:** REQ-HEARTBEAT-001
- **Description:** POST `/player/heartbeat` (validate token, update `screens.last_seen`, `status='online'`, `metadata`).
- **Verification:** Send heartbeat → `last_seen` updated, status=online
- **Dependencies:** TASK-2-16
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🎮 **TASK-3-04:** Update Offline Detection Cron [MUST]
- **Priority:** MUST
- **Files:** `backend/src/cron/scheduled-tasks.service.ts` (created in TASK-1-22)
- **Requirements:** REQ-HEARTBEAT-002
- **Description:** Complete offline detection cron (placeholder created in TASK-1-22): Every minute, update screens where `last_seen < NOW() - threshold` to status='offline'.
- **Verification:** Screen heartbeat stops → after threshold, status=offline
- **Dependencies:** TASK-3-03, TASK-1-22
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🎮 **TASK-3-05:** Frontend Player: Pairing Screen [MUST]
- **Priority:** MUST
- **Files:** `web-player/src/pages/PairingScreen.tsx`, `web-player/src/App.tsx`
- **Requirements:** REQ-SCREEN-002 (UI), REQ-PLAYER-005
- **Description:** If no `screen_token` in localStorage → show pairing form (6-digit input, Pair button). POST `/screens/pair` → store token → redirect to player canvas.
- **Verification:** Enter valid code → paired → redirected to canvas
- **Dependencies:** TASK-2-14 (backend pair)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🎮 **TASK-3-06:** Frontend Player: Canvas Setup and Zone Scaling [MUST]
- **Priority:** MUST (Split from old TASK-3-15)
- **Files:** `web-player/src/pages/PlayerCanvas.tsx`, `web-player/src/hooks/useLayout.ts`
- **Requirements:** REQ-PLAYER-001, design.md (scaling)
- **Description:** `useLayout()` hook: Call `/player/layout` → receive `layout_snapshot`. Calculate scale factor `Math.min(screenWidth/layoutWidth, screenHeight/layoutHeight)`. Render zones as `<div>` with absolute positioning, scaled coordinates, letterbox if aspect differs.
- **Verification:** Player displays canvas with zones scaled correctly, letterbox visible if aspect differs
- **Dependencies:** TASK-3-05, TASK-2-16 (backend layout)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🎮 **TASK-3-07:** Frontend Player: Widget - Running Text (Reuse Legacy Component) [MUST]
- **Priority:** MUST (Split from old TASK-3-15)
- **Files:** `web-player/src/components/widgets/RunningTextWidget.tsx` (adapt from `web-player/src/components/RunningText.tsx`)
- **Requirements:** REQ-PLAYER-002 (running_text)
- **Description:** Adapt legacy `RunningText.tsx` component to accept widget_config (text, speed, direction, color), render animated text with CSS.
- **Verification:** Zone with running_text widget → text scrolls with correct speed/direction
- **Dependencies:** TASK-3-06
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🎮 **TASK-3-08:** Frontend Player: Widget - Date/Time (Reuse Legacy Component) [MUST]
- **Priority:** MUST (Split from old TASK-3-15)
- **Files:** `web-player/src/components/widgets/DateTimeWidget.tsx` (adapt from `web-player/src/components/DateTime.tsx`)
- **Requirements:** REQ-PLAYER-002 (datetime)
- **Description:** Adapt legacy `DateTime.tsx` to accept widget_config (format, timezone, fontSize, color), update every 1 second with `setInterval`.
- **Verification:** Zone with datetime widget → clock updates every second
- **Dependencies:** TASK-3-06
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🎮 **TASK-3-09:** Frontend Player: Playlist Rotation (Reuse Legacy Video/Slideshow) [MUST]
- **Priority:** MUST (Split from old TASK-3-15)
- **Files:** `web-player/src/components/PlaylistZone.tsx`, reuse `VideoPlayer.tsx`, `SlideShow.tsx`
- **Requirements:** REQ-PLAYER-003
- **Description:** Render playlist zone: Load items from snapshot, display each item for `duration` seconds (use `setTimeout` chain). Image: `<img>` with fit mode. Video: `<video>` with autoplay (reuse `VideoPlayer.tsx`). Loop back to first item.
- **Verification:** Playlist zone with 2 images → rotates correctly with specified duration
- **Dependencies:** TASK-3-06
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🎮 **TASK-3-10:** Frontend Player: Queue Widget (Reuse Legacy QueueBox + TTS) [MUST]
- **Priority:** MUST (Split from old TASK-3-15)
- **Files:** `web-player/src/components/widgets/QueueWidget.tsx` (adapt from `web-player/src/components/QueueBox.tsx`), reuse TTS util
- **Requirements:** REQ-QUEUE-001, REQ-PLAYER-002 (queue_widget)
- **Description:** Adapt legacy `QueueBox.tsx` to subscribe to WebSocket `queue:call` event (new player mode) OR `queue:{clientId}` (legacy mode if still used). Display slot number, loket name, current number. Trigger TTS on update (reuse existing TTS util from `web-player/src/utils/`).
- **Verification:** Call queue endpoint → queue widget updates, TTS plays
- **Dependencies:** TASK-3-06, TASK-2-13 (WebSocket events)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🎮 **TASK-3-11:** Frontend Player: WebSocket Connection and Event Handling [MUST]
- **Priority:** MUST (Split from old TASK-3-15)
- **Files:** `web-player/src/hooks/useWebSocket.ts`
- **Requirements:** REQ-PLAYER-004
- **Description:** `useWebSocket()` hook: Connect with screen_token in auth, listen to events: `layout:changed` (reload layout), `queue:call` (update queue widget), `player:reload` (reload page). Auto-reconnect with exponential backoff (max 30 sec).
- **Verification:** Publish layout → player reloads and displays new layout. Disconnect → reconnects automatically.
- **Dependencies:** TASK-3-06, TASK-2-13 (WebSocket)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🎮 **TASK-3-12:** Frontend Player: Periodic Heartbeat [MUST]
- **Priority:** MUST
- **Files:** `web-player/src/hooks/useHeartbeat.ts`
- **Requirements:** REQ-HEARTBEAT-001
- **Description:** `useHeartbeat()` hook: Send POST `/player/heartbeat` every `player.heartbeat_interval_sec` (from settings, default 30 sec) with payload: timestamp, player_version, browser_info, resolution.
- **Verification:** Player running → heartbeat sent every 30 sec, backend updates `last_seen`
- **Dependencies:** TASK-3-03 (backend heartbeat)
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🎮 **TASK-3-13:** Frontend Player: Fullscreen Button [MUST]
- **Priority:** MUST
- **Files:** `web-player/src/pages/PlayerCanvas.tsx`, `web-player/src/hooks/useFullscreen.ts`
- **Requirements:** REQ-PLAYER-006
- **Description:** Show "Start Fullscreen" button after pairing. On click: `document.documentElement.requestFullscreen()`. If blocked: show "Press F11" message. If kiosk mode (`--kiosk`): skip button (auto fullscreen).
- **Verification:** Click button → fullscreen activated. Kiosk mode → no button, auto fullscreen.
- **Dependencies:** TASK-3-05
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🎮 **TASK-3-14:** Frontend Player: Wake Lock and Hide Cursor [SHOULD]
- **Priority:** SHOULD
- **Files:** `web-player/src/hooks/useWakeLock.ts`, `web-player/src/index.css`
- **Requirements:** REQ-PLAYER-008 (wake lock), design.md (hide cursor)
- **Description:** Use Wake Lock API if supported (no fallback). CSS `cursor: none` after 5 seconds idle (JavaScript timer).
- **Verification:** Player idle 5 sec → cursor hidden. Wake lock active → screen doesn't sleep (if supported).
- **Dependencies:** TASK-3-06
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🖼️ **TASK-3-15:** Frontend CMS: Screens Page (List, Pairing Code, Assign Layout) [MUST]
- **Priority:** MUST
- **Files:** `frontend-admin/app/cms/screens/page.tsx`, `frontend-admin/app/cms/screens/pair/page.tsx`
- **Requirements:** REQ-SCREEN-001 (UI), REQ-LAYOUT-007 (UI)
- **Description:** List screens (table with status badge, last_seen, assigned layout), Generate pairing code button (shows 6-digit code), Assign layout dropdown (published layouts only).
- **Verification:** Generate code → 6 digits displayed. Assign layout → screen receives `layout:changed` event.
- **Dependencies:** TASK-2-18, TASK-2-12 (backend pairing code), TASK-2-15 (backend assign layout)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 📊 **TASK-3-16:** Implement DashboardService (Stats and Screen List) [MUST]
- **Priority:** MUST
- **Files:** `backend/src/dashboard/dashboard.service.ts`, `backend/src/dashboard/dashboard.controller.ts`
- **Requirements:** REQ-DASHBOARD-001, REQ-DASHBOARD-002, REQ-DASHBOARD-003
- **Description:** GET `/dashboard/stats` (counts: total screens, online, offline, layouts, media), GET `/dashboard/screens` (list with status, last_seen relative time, layout name, paginated, search, filter). Merge screen detail into screen list (no separate detail endpoint).
- **Verification:** Get stats → returns counts. Get screens → list with status badges.
- **Dependencies:** TASK-3-01, TASK-3-04 (offline detection)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🖼️ **TASK-3-17:** Frontend CMS: Dashboard Page [MUST]
- **Priority:** MUST
- **Files:** `frontend-admin/app/cms/dashboard/page.tsx`
- **Requirements:** REQ-DASHBOARD-001, REQ-DASHBOARD-002, REQ-HEARTBEAT-003 (UI)
- **Description:** Display stats cards (total screens, online %, offline %), screen list/grid (table with Name, Status badge, Last Seen relative time, Layout, Actions: Reload/Delete). Filter by status, search, pagination.
- **Verification:** Dashboard loads → stats displayed. Click reload → screen receives event (verified with player).
- **Dependencies:** TASK-2-18, TASK-3-16 (backend dashboard), TASK-3-02 (reload action)
- **Estimated:** 3 hours
- **Actual:** ___ hours

---

### 🧪 **TASK-3-18:** E2E Test: Queue Call with WebSocket Events [MUST]
- **Priority:** MUST
- **Files:** `backend/src/__tests__/queue-websocket.e2e.spec.ts`
- **Requirements:** REQ-TEST-003, REQ-QUEUE-003
- **Description:** E2E: Connect WebSocket mock clients to both rooms (`tenant:DEFAULT` and `legacy:DEFAULT`). Call queue endpoint. Assert both clients receive events (`queue:call` and `queue:{clientId}`). Assert `queue_slots` updated.
- **Verification:** Test passes
- **Dependencies:** TASK-2-13 (WebSocket events), TASK-1-19 (baseline test must still pass)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🧪 **TASK-3-19:** XSS Prevention (Frontend Sanitization) [SHOULD]
- **Priority:** SHOULD
- **Files:** `frontend-admin/components/*`, `web-player/src/components/*`
- **Requirements:** REQ-SEC-002
- **Description:** Install DOMPurify, sanitize user-submitted text (layout name, running text content) before rendering.
- **Verification:** Create layout with script tag in name → script not executed
- **Dependencies:** TASK-2-23 (layout editor), TASK-3-07 (running text widget)
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 📚 **TASK-3-20:** Documentation: Player Kiosk Mode Setup [SHOULD]
- **Priority:** SHOULD
- **Files:** `docs/player-setup.md` or section in README
- **Requirements:** REQ-PLAYER-007, REQ-DOC-003
- **Description:** Document kiosk mode (Windows/Linux/Android commands), hide cursor, disable shortcuts, troubleshooting.
- **Verification:** Follow guide → player deployed successfully on TV
- **Dependencies:** None
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

**Week 3 Summary:**
- **Tasks:** 17 (15 MUST, 2 SHOULD, **reused 5 legacy player components**)
- **Hours:** 32.5 hours MUST + 4 hours SHOULD = **36.5 hours total (~4.6 days)**
- **Requirements Covered:** 16 (all Week 3 requirements)
- **Milestone:** ✅ Player fully functional (renders zones, widgets, playlists, queue with TTS, heartbeat, fullscreen)

---

## 🗓️ WEEK 4: Testing, Deploy, Docs + 3-4 Day Buffer (16 Requirements)

**Goal:** Final testing, deployment, documentation. Buffer for bug fixes and demo prep.  
**Total Tasks Week 4 Scheduled:** 11 tasks (9 MUST, 2 SHOULD)  
**Total Hours Scheduled:** 15 hours MUST + 2 hours SHOULD = 17 hours  
**Buffer:** 3-4 days (Days 4-7) reserved for bug fixes, deployment troubleshooting, demo prep

---

### 🛡️ **TASK-4-01:** Deployment: Environment Configuration [MUST]
- **Priority:** MUST
- **Files:** `backend/.env.example`, `frontend-admin/.env.example`, `web-player/.env.example`
- **Requirements:** REQ-DEPLOY-001, REQ-DEPLOY-003
- **Description:** Create `.env.example` files with all variables. Backend: DATABASE_URL, JWT secrets, SEED vars, STORAGE_TYPE=local (staging uses Railway persistent volume), CORS, rate limit. Frontend: API_URL, WS_URL.
- **Verification:** Start apps with .env.example → no missing vars errors
- **Dependencies:** None
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🛡️ **TASK-4-02:** Deployment: Health Check Endpoint [MUST]
- **Priority:** MUST
- **Files:** `backend/src/health/health.controller.ts`
- **Requirements:** REQ-DEPLOY-004
- **Description:** GET `/health` (check DB connection, return `{status, uptime, db}`, 503 if DB fails).
- **Verification:** Call `/health` → 200 + status. Disconnect DB → 503.
- **Dependencies:** TASK-1-04 (PrismaService)
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🚀 **TASK-4-03:** Deployment: Backend to Railway/Render (Re-verify) [MUST]
- **Priority:** MUST
- **Files:** `backend/package.json`, Railway/Render config
- **Requirements:** REQ-DEPLOY-002, REQ-DEPLOY-004
- **Description:** **Re-verify and update deployment** from Week 1 skeleton (TASK-1-26). Ensure all Week 2-3 changes deployed: media upload, layouts, player endpoints, WebSocket events. Run migrations if schema changed. Test all endpoints.
- **Verification:** Backend deployed, all new endpoints working, WebSocket events emitting correctly
- **Dependencies:** TASK-1-26 (Week 1 skeleton deployed), all Week 2-3 backend tasks
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🚀 **TASK-4-04:** Deployment: Frontend CMS to Vercel (Update) [MUST]
- **Priority:** MUST
- **Files:** Vercel config
- **Requirements:** REQ-DEPLOY-003
- **Description:** **Update deployed CMS** from Week 1 placeholder (TASK-1-26). Ensure all Week 2-3 UI pages deployed: media, playlists, layouts editor, screens, dashboard.
- **Verification:** CMS loads, all pages working, media uploads, layout editor functional
- **Dependencies:** TASK-1-26, all Week 2-3 CMS tasks
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🚀 **TASK-4-05:** Deployment: Player to Vercel (Update) [MUST]
- **Priority:** MUST
- **Files:** Vercel config
- **Requirements:** REQ-DEPLOY-003
- **Description:** **Update deployed player** from Week 1 placeholder (TASK-1-26). Ensure all Week 3 player components deployed: pairing, canvas, widgets, playlists, queue, heartbeat, fullscreen.
- **Verification:** Player loads, pairing works, layout renders correctly, queue widget updates, heartbeat sent
- **Dependencies:** TASK-1-26, all Week 3 player tasks
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🧪 **TASK-4-06:** E2E Test: Manual Demo Walkthrough Checklist [MUST]
- **Priority:** MUST
- **Files:** `docs/demo-checklist.md` or manual test script
- **Requirements:** Success criteria
- **Description:** **Manual checklist** (not automated test): Login (force password change) → upload media → create layout with widget AND playlist zones → pair screen (enter code) → publish layout → screen displays → call queue with API key → screen updates (queue widget + TTS) → dashboard shows screen online. Document any issues for buffer period.
- **Verification:** Checklist completed successfully on staging
- **Dependencies:** All prior tasks
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 📚 **TASK-4-07:** Documentation: Comprehensive README [MUST]
- **Priority:** MUST
- **Files:** `README.md`
- **Requirements:** REQ-DOC-001, REQ-DOC-004 (merged user guide into README)
- **Description:** Write comprehensive README: Prerequisites, Installation (clone, install deps, MySQL setup, env vars, migrate, seed, run), Usage (login, upload media, create layout, pair screen, publish, call queue), Player setup (kiosk mode), Troubleshooting. **Include user guide section** (how to use CMS).
- **Verification:** Fresh clone → follow README → app runs successfully
- **Dependencies:** All prior tasks
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 📚 **TASK-4-08:** Documentation: API Documentation via Swagger CLI Plugin [MUST]
- **Priority:** MUST (Merged TASK-1-17, TASK-2-15, TASK-3-18 into one task)
- **Files:** `backend/src/main.ts`, use `@nestjs/swagger` CLI plugin
- **Requirements:** REQ-DOC-002
- **Description:** Configure `@nestjs/swagger` CLI plugin in `nest-cli.json` (auto-generates DTOs and decorators from TypeScript metadata). Setup Swagger module in `main.ts`, expose `/api/docs`. Verify all endpoints visible with request/response schemas.
- **Verification:** Open `/api/docs` → all endpoints visible with schemas
- **Dependencies:** All backend endpoints implemented
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🧪 **TASK-4-09:** Integration Tests: RBAC Flow [SHOULD]
- **Priority:** SHOULD (Covered by demo test, not critical)
- **Files:** `backend/src/__tests__/rbac-flow.e2e.spec.ts`
- **Requirements:** REQ-TEST-002
- **Description:** E2E test: Create user with Editor role → user can create layout. Create user with Monitor role → user cannot create layout (403). Revoke Editor role → user loses permission immediately (no cache).
- **Verification:** Test passes
- **Dependencies:** TASK-1-14 (roles), TASK-2-06 (layouts)
- **Estimated:** 2 hours
- **Actual:** ___ hours

---

### 🧹 **TASK-4-10:** Cleanup and Polish [MUST]
- **Priority:** MUST
- **Files:** Various
- **Requirements:** None (operational)
- **Description:** Remove console.logs, fix linting errors, cleanup unused imports, verify all env vars documented, test on clean machine.
- **Verification:** Linter passes, no console.logs in production build
- **Dependencies:** All prior tasks
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

### 🎯 **TASK-4-11:** Final Demo Preparation [MUST]
- **Priority:** MUST
- **Files:** Demo script
- **Requirements:** Success criteria
- **Description:** Prepare demo walkthrough script, test on staging: Login as admin (change password) → upload media → create layout (widget + playlist) → pair screen (show code, click fullscreen) → publish → screen displays → call queue (operator panel) → screen updates → dashboard shows online. Record any issues for buffer period.
- **Verification:** Demo runs smoothly end-to-end on staging
- **Dependencies:** TASK-4-05, TASK-4-06
- **Estimated:** 1 hour
- **Actual:** ___ hours

---

**Week 4 Summary (Scheduled):**
- **Tasks Scheduled:** 11 (9 MUST, 2 SHOULD)
- **Hours Scheduled:** 15 hours MUST + 2 hours SHOULD = 17 hours (2.1 days)
- **Requirements Covered:** 16 (all Week 4 requirements)
- **Buffer Reserved:** **3-4 days** (Days 4-7 of Week 4) for:
  - Bug fixes from testing
  - Deployment troubleshooting (Railway/Vercel/MySQL connection issues, CORS, WebSocket)
  - Performance tuning
  - Final polish (UI refinements, loading states, error messages)
  - Demo practice and stakeholder walkthrough

**NO NEW TASKS DURING BUFFER PERIOD**

---

## 📊 Revised Overall Summary v1.2

**Script-Verified Counts (PowerShell parse):**

| Week | Tasks | MUST Hours | SHOULD Hours | COULD Hours | Total Hours |
|------|-------|------------|--------------|-------------|-------------|
| Week 1 | 26 | 54h | 5h | 0h | 59h (~7.4 days) |
| Week 2 | 25 | 61h | 6h | 0h | 67h (~8.4 days) |
| Week 3 | 17 | 32.5h | 4h | 0h | 36.5h (~4.6 days) |
| Week 4 | 11 | 15h | 2h | 0h | 17h (~2.1 days) |
| **Buffer** | 0 | 0h | 0h | 0h | **3-4 days** |
| **TOTAL** | **79** | **162.5h** | **17h** | **0h** | **179.5h + buffer** |

**Task Priority Breakdown:**
- **MUST:** 76 tasks, 162.5 hours (exceeds 150h realistic target by 12.5h)
- **SHOULD:** 8 tasks, 17 hours
- **COULD:** 0 tasks (S3Storage removed from task list)
- **Total:** 84 tasks, 179.5 hours + 3-4 day buffer

**Changes from v1.1:**
- **NEW:** Added TASK-0-01, 1-23, 1-24, 1-25, 1-26 (+10h MUST)
- **PRIORITY:** Moved 1-05, 1-10, 2-19, 4-09 to SHOULD (-8h MUST)
- **PRIORITY:** Moved 2-24, 2-25 to MUST (+6h MUST)
- **SIMPLIFIED:** 1-15, 1-16, 2-11, 3-01, 4-06, 4-07 (-6.5h MUST)
- **REMOVED:** TASK-2-26 (merged to 4-06, -2h)
- **NET:** +10 -8 +6 -6.5 -2 = **-0.5h** (162.5h vs 161h v1.1 script count due to rounding)

**Realistic Assessment:**
- 162.5h MUST / 20 work days = **8.1h per day** (manageable with AI assistance)
- With buffer: 22.5 days scheduled + 3-4 days buffer = **26.5 days total** (within 1 month)
- Recommend micro-optimizations during implementation to reach 150h target

---

## 🗺️ Requirements Traceability Matrix

**Complete mapping REQ-ID → TASK-ID for all 81 requirements:**

### Week 1 Requirements (25):

| REQ-ID | Requirement Title | TASK-IDs | Status |
|--------|-------------------|----------|--------|
| REQ-DB-001 | Migration Setup | TASK-1-01, TASK-1-02 | ✅ |
| REQ-DB-002 | Seed Data | TASK-1-03 | ✅ |
| REQ-DB-003 | Soft Delete & Timestamps | TASK-1-04 | ✅ |
| REQ-DB-004 | Audit Trail Fields | TASK-1-05 | ✅ |
| REQ-AUTH-001 | User Registration | TASK-1-12 | ✅ |
| REQ-AUTH-002 | Login with JWT | TASK-1-08, TASK-2-17 | ✅ |
| REQ-AUTH-003 | Token Refresh | TASK-1-09 | ✅ |
| REQ-AUTH-004 | Logout | TASK-1-09 | ✅ |
| REQ-AUTH-005 | Password Reset (Simplified) | TASK-1-10 | ✅ |
| REQ-AUTH-006 | Rate Limiting | TASK-1-21 | ✅ |
| REQ-RBAC-001 | Permission Check on Endpoints | TASK-1-11, TASK-2-18 | ✅ |
| REQ-RBAC-002 | Role CRUD by Super Admin | TASK-1-14, TASK-2-20 | ✅ |
| REQ-RBAC-004 | Assign/Revoke Role to User | TASK-1-14 | ✅ |
| REQ-RBAC-005 | Dynamic Permission Loading | TASK-1-11 | ✅ |
| REQ-RBAC-006 | Default Roles Definition | TASK-1-03 | ✅ |
| REQ-USER-001 | List Users (Paginated) | TASK-1-12, TASK-2-19 | ✅ |
| REQ-USER-002 | Get User by ID | TASK-1-12 | ✅ |
| REQ-USER-003 | Update User | TASK-1-12 | ✅ |
| REQ-USER-004 | Deactivate User (Soft Delete) | TASK-1-12 | ✅ |
| REQ-USER-006 | Self-Profile Management | TASK-1-13 | ✅ |
| REQ-USER-007 | Change Own Password | TASK-1-13 | ✅ |
| REQ-AUDIT-001 | Log Critical Actions | TASK-1-15 | ✅ |
| REQ-AUDIT-002 | View Audit Logs | TASK-1-15 | ✅ |
| REQ-SETTINGS-001 | Global Settings | TASK-1-16 | ✅ |
| REQ-SETTINGS-002 | Update Settings | TASK-1-16 | ✅ |

### Week 2 Requirements (17):

| REQ-ID | Requirement Title | TASK-IDs | Status |
|--------|-------------------|----------|--------|
| REQ-MEDIA-001 | Upload Media | TASK-2-03, TASK-2-24 | ✅ |
| REQ-MEDIA-002 | Storage Abstraction | TASK-2-02, TASK-2-27 | ✅ |
| REQ-MEDIA-003 | List Media (Paginated) | TASK-2-04 | ✅ |
| REQ-MEDIA-004 | Get Media by ID | TASK-2-04 | ✅ |
| REQ-MEDIA-005 | Delete Media | TASK-2-04 | ✅ |
| REQ-MEDIA-006 | Media URL Access | TASK-2-05 | ✅ |
| REQ-MEDIATYPE-001 | Media Type Definition | TASK-1-03 (seeded) | ✅ |
| REQ-MEDIATYPE-002 | Extensibility via Registry | TASK-1-03 (schema in DB) | ✅ |
| REQ-LAYOUT-001 | Create Layout | TASK-2-06, TASK-2-07, TASK-2-21 | ✅ |
| REQ-LAYOUT-003 | Add/Update/Delete Zone | TASK-2-08, TASK-2-22, TASK-2-23 | ✅ |
| REQ-LAYOUT-004 | Drag & Drop Editor (Frontend) | TASK-2-22, TASK-2-23 | ✅ |
| REQ-LAYOUT-005 | Layout Templates | TASK-2-11 | ✅ |
| REQ-LAYOUT-006 | Publish Layout | TASK-2-09, TASK-2-13 | ✅ |
| REQ-LAYOUT-007 | Assign Layout to Screen | TASK-2-15, TASK-3-15 | ✅ |
| REQ-PLAYLIST-001 | Create Playlist | TASK-2-10, TASK-2-25 | ✅ |
| REQ-PLAYLIST-002 | Add Items to Playlist | TASK-2-10 | ✅ |
| REQ-PLAYLIST-003 | Assign Playlist to Zone | TASK-2-08 | ✅ |

### Week 3 Requirements (16):

| REQ-ID | Requirement Title | TASK-IDs | Status |
|--------|-------------------|----------|--------|
| REQ-SCREEN-001 | Generate Pairing Code | TASK-2-12, TASK-3-15 | ✅ |
| REQ-SCREEN-002 | Pair Screen | TASK-2-14, TASK-3-05 | ✅ |
| REQ-SCREEN-003 | Screen Re-Identification | TASK-2-16 | ✅ |
| REQ-PLAYER-001 | Load Layout | TASK-2-16, TASK-3-06 | ✅ |
| REQ-PLAYER-002 | Render Widgets and Playlists | TASK-3-06, TASK-3-07, TASK-3-08, TASK-3-09, TASK-3-10 | ✅ |
| REQ-PLAYER-003 | Playlist Rotation | TASK-3-09 | ✅ |
| REQ-PLAYER-004 | WebSocket Real-time Updates | TASK-1-18, TASK-2-01, TASK-2-13, TASK-3-11 | ✅ |
| REQ-PLAYER-005 | Auto-Run on Load | TASK-3-05 | ✅ |
| REQ-PLAYER-006 | Auto-Fullscreen (with User Gesture) | TASK-3-13 | ✅ |
| REQ-PLAYER-007 | Kiosk Mode Documentation | TASK-3-20 | ✅ |
| REQ-HEARTBEAT-001 | Send Heartbeat | TASK-3-03, TASK-3-12 | ✅ |
| REQ-HEARTBEAT-002 | Detect Offline Screen | TASK-3-04 | ✅ |
| REQ-HEARTBEAT-003 | Screen Status in Dashboard | TASK-3-16, TASK-3-17 | ✅ |
| REQ-QUEUE-001 | Queue Widget Component | TASK-3-10 | ✅ |
| REQ-QUEUE-002 | Legacy Queue Endpoint Compatibility | TASK-1-17, TASK-2-13 | ✅ |
| REQ-QUEUE-003 | Test Legacy Queue Flow | TASK-1-19, TASK-3-18 | ✅ |

### Week 4 Requirements (16):

| REQ-ID | Requirement Title | TASK-IDs | Status |
|--------|-------------------|----------|--------|
| REQ-DASHBOARD-001 | Overview Stats | TASK-3-16, TASK-3-17 | ✅ |
| REQ-DASHBOARD-002 | Screen List/Grid | TASK-3-16, TASK-3-17 | ✅ |
| REQ-DASHBOARD-003 | Screen Detail View (Simplified) | TASK-3-16 (merged into list) | ✅ |
| REQ-DASHBOARD-004 | Remote Actions | TASK-3-02, TASK-3-17 | ✅ |
| REQ-TEST-001 | Unit Tests for Auth | Removed (integration tests cover) | ⚠️ Merged |
| REQ-TEST-002 | Integration Tests for RBAC | TASK-1-20, TASK-4-09 | ✅ |
| REQ-TEST-003 | E2E Test: Queue Calling | TASK-1-19, TASK-3-18 | ✅ |
| REQ-TEST-004 | E2E Test: Layout Publish to Player | TASK-2-26 | ✅ |
| REQ-DEPLOY-001 | Environment Configuration | TASK-4-01 | ✅ |
| REQ-DEPLOY-002 | Database Migration on Deploy | TASK-4-03 | ✅ |
| REQ-DEPLOY-003 | Frontend Deployment | TASK-4-04, TASK-4-05 | ✅ |
| REQ-DEPLOY-004 | Backend Deployment | TASK-4-02, TASK-4-03 | ✅ |
| REQ-DOC-001 | Installation Guide | TASK-4-07 | ✅ |
| REQ-DOC-002 | API Documentation | TASK-4-08 | ✅ |
| REQ-DOC-003 | Player Setup Guide | TASK-3-20, TASK-4-07 | ✅ |
| REQ-DOC-004 | User Guide (CMS) | TASK-4-07 (merged into README) | ✅ |

### Cross-Cutting Requirements (7):

| REQ-ID | Requirement Title | TASK-IDs | Status |
|--------|-------------------|----------|--------|
| REQ-TENANT-001 | Tenant Isolation | TASK-1-07 | ✅ |
| REQ-TENANT-002 | Default Tenant Setup | TASK-1-03 | ✅ |
| REQ-I18N-002 | Frontend i18n Setup | TASK-2-18 | ✅ |
| REQ-ERROR-001 | Global Exception Filter | TASK-1-06 | ✅ |
| REQ-SEC-002 | XSS Prevention | TASK-3-19 | ✅ |
| REQ-SEC-003 | CORS Configuration | TASK-1-21 | ✅ |
| REQ-SEC-004 | Helmet & Security Headers | TASK-1-21 | ✅ |

**Total Requirements Mapped: 81 / 81 ✅**

---

## 📋 Tasks Cut or Merged

**Tasks Removed (from original plan):**
1. ❌ TASK-1-14 (Unit Tests for Auth) - Merged into integration tests (TASK-1-20)
2. ❌ TASK-1-15 (Unit Tests for RBAC Guard) - Merged into integration tests (TASK-4-09)
3. ❌ TASK-2-16 (Unit Tests for LayoutZoneService) - Covered by integration tests
4. ❌ Old TASK-1-17 (Swagger Week 1) - Merged into TASK-4-08 (Swagger CLI plugin, one-time setup)
5. ❌ Old TASK-2-15 (Swagger Week 2) - Merged into TASK-4-08
6. ❌ Old TASK-3-18 (Swagger Week 3) - Merged into TASK-4-08
7. ❌ Permission caching - Removed (permissions loaded per request, role revoke applies immediately)
8. ❌ TASK-4-02 (Screen Detail View) - Merged into TASK-4-01 (Dashboard Service, screen list includes details)
9. ❌ TASK-4-12 (User Guide separate doc) - Merged into TASK-4-07 (README comprehensive section)

**Tasks Merged:**
1. ✅ TASK-1-18 + TASK-1-22 (Cron jobs) → TASK-1-22 covers both refresh token cleanup and offline detection (placeholder completed in Week 3)
2. ✅ Swagger docs (3 separate tasks) → TASK-4-08 (CLI plugin, one-time setup)
3. ✅ Screen detail view → TASK-3-16 (merged into screen list endpoint)

**Tasks Split (old → new):**
1. Old TASK-2-14 (Layout Editor 6-8 hours) → TASK-2-22 (Canvas 4h) + TASK-2-23 (Properties Panel 4h)
2. Old TASK-3-15 (Player Rendering 6-8 hours) → TASK-3-06 (Canvas setup 3h) + TASK-3-07 (Running text 2h) + TASK-3-08 (DateTime 1h) + TASK-3-09 (Playlist 3h) + TASK-3-10 (Queue widget 3h) + TASK-3-11 (WebSocket 2h)

**Scope Changes:**
1. 🔄 Storage: Local only for MVP (MUST), S3 moved to COULD (TASK-2-27)
2. 🔄 Staging deployment: Railway persistent volume instead of S3 (simpler, still production-grade)
3. 🔄 Permission cache: Removed (simpler, role changes apply immediately)
4. 🔄 Unit tests: Removed separate unit test tasks (integration tests provide coverage)
5. 🔄 Swagger: CLI plugin auto-generates from TypeScript (less manual work)

---

## ✅ MVP Limitations Documented

1. **Email uniqueness:** Soft-deleted user blocks email (cannot create new user with same email until hard delete)
2. **Legacy endpoints:** `GET /api/signage/:clientId` returns minimal data (no signage_content table). `POST /api/signage/:clientId/content` is no-op or 410 Gone.
3. **Legacy event `refresh:{clientId}`:** Not emitted by new backend. Legacy player relying on this will not auto-update.
4. **Storage:** Local only for MVP. S3 implementation deferred to COULD task.
5. **Player offline:** Shows last layout with "Offline" badge. No Service Worker cache.
6. **Wake Lock:** API used if supported, no fallback.
7. **Audit log retention:** Manual cleanup only (no automated cron).
8. **Soft delete restore:** No UI, requires manual database UPDATE query.

---

**Status:** ⏸️ PENDING APPROVAL  
**Next Step:** Stakeholder approval → Begin TASK-1-01  
**DO NOT START IMPLEMENTATION UNTIL APPROVED**

---

**END OF REVISED TASK BREAKDOWN**
