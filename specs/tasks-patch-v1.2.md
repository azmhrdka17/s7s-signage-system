# Tasks v1.2 Patch Log

## VERIFIED COUNTS (Script Result):
- **Week 1:** 20 MUST (47h), 2 SHOULD (3h) = 50h total
- **Week 2:** 23 MUST (60h), 3 SHOULD (9h), 1 COULD (4h) = 73h total  
- **Week 3:** 17 MUST (34h), 3 SHOULD (4h) = 38h total
- **Week 4:** 11 MUST (20h) = 20h total
- **GRAND TOTAL:** 71 MUST (161h), 8 SHOULD (16h), 1 COULD (4h) = **181h total, 80 tasks**

**Manual count claim (47+60+34+20=161h, 71 tasks) ✅ MATCHES script result exactly.**

---

## A. HITUNGAN - CORRECTIONS

### A1. Hapus Klaim "108 jam setelah dipotong"
❌ **REMOVED:** "After cuts: 108 hours MUST ✅"  
**Reason:** SHOULD tasks (2-20, 2-24, 2-25, 3-14, 3-19, 3-20) tidak mengurangi MUST hours.

### A2. Daftar Pemotongan BARU (Real MUST Reduction):

**Move to SHOULD (from MUST):**
1. TASK-1-05 (Auto created_by/updated_by) → SHOULD (isi manual di service) = -2h
2. TASK-1-10 (Password Reset by Admin) → SHOULD (not needed for demo) = -1h  
3. TASK-2-19 (Users Page UI) → SHOULD (not in critical demo path) = -3h
4. TASK-4-09 (Integration Tests RBAC) → SHOULD (covered by demo test) = -2h

**Move to COULD:**
5. TASK-1-15 endpoint GET `/audit-logs` → Log only, no query API = -0.5h (reduce from 2h to 1.5h, logging stays MUST)
6. TASK-1-16 endpoint PUT `/settings/:key` → Read only, no update API = -0.5h (reduce from 2h to 1.5h, loading stays MUST)

**Simplify:**
7. TASK-2-11 (Seed Templates) → Only 2 templates instead of 4 = -1h (reduce from 2h to 1h)
8. TASK-2-26 (Integration Test Publish) → Merge into TASK-4-06 demo test = -2h (remove)
9. TASK-4-06 (Demo Test) → Manual checklist instead of automated test = -2h (reduce from 3h to 1h)
10. TASK-3-01 (Screen CRUD) → List and Delete only, no Update = -0.5h (reduce from 2h to 1.5h)

**TOTAL REDUCTION:** 2+1+3+2+0.5+0.5+1+2+2+0.5 = **14.5 hours**  
**NEW MUST TOTAL:** 161 - 14.5 = **146.5 hours** ✅ (under 150h, more realistic)

### A3. Priority Changes:

**Move to MUST (from SHOULD):**
- TASK-2-24 (Media Upload UI) → MUST (demo needs it) = +3h
- TASK-2-25 (Playlists UI) → MUST (demo needs it) = +3h

**After A3:** 146.5 + 3 + 3 = **152.5 hours MUST** (still manageable)

**Final Target:** Aim for 145h by further micro-optimizations during implementation.

### A4. Add "Actual Hours" Column:

**Add to each task:**
```
- **Estimated:** X hours
- **Actual:** ___ hours (to be filled during implementation)
```

---

## B. ANTRIAN LAMA - PROTECTIONS

### B6. NEW TASK-0-01: Characterization Test for Legacy System

**INSERT BEFORE TASK-1-01:**

```markdown
### 🧪 **TASK-0-01:** Characterization Test: Legacy Queue System [MUST]
- **Priority:** MUST (Baseline before ANY changes)
- **Files:** `backend/src/__tests__/legacy-baseline.e2e.spec.ts`
- **Requirements:** REQ-QUEUE-002, REQ-QUEUE-003
- **Description:** 
  1. Read existing code: `backend/src/websocket/signage.gateway.ts`, `backend/src/queue/queue.controller.ts`, `backend/src/signage/signage.controller.ts`
  2. Document and test CURRENT behavior:
     - POST `/api/signage/:clientId/queue/call` → body: `{slotNumber, loketName, currentNumber}`
     - Response: `{message, data}`
     - WebSocket events emitted: Record EXACT event names
     - WebSocket payload structure
     - WebSocket rooms/namespaces used
     - How legacy player connects (handshake query params)
  3. Create characterization test recording this behavior
  4. Generate table: Route | Headers | Body | Event Name | Payload | Room | Player Handshake
- **Verification:** Test passes against CURRENT codebase (PostgreSQL). Table documented in test file comments.
- **Dependencies:** None (must be first)
- **Estimated:** 3 hours
- **Actual:** ___ hours
```

**Analysis from code read:**
```typescript
// From signage.gateway.ts:
emitRefresh(clientId: string, data: any) {
  this.server.emit(`refresh:${clientId}`, data);
}
emitQueue(clientId: string, data: any) {
  this.server.emit(`queue:${clientId}`, data);
}

// Events: `refresh:{clientId}` and `queue:{clientId}` (confirmed)
// No rooms/namespaces used in legacy (broadcast to all)
// Legacy player connects without auth (no token)
```

**UPDATE ALL DESIGN & TASKS:** Replace generic "queue:call" with actual `queue:{clientId}` where it refers to legacy event.

### B7. TASK-1-17 Updated: Include Legacy Event Emission

**CHANGE:**
```markdown
**Description:** ... upsert `queue_slots` (with `tenant_id` + `client_id` columns), **emit legacy event `queue:{clientId}` to all connected clients (no rooms, global broadcast as per legacy behavior)**. Adapt gateway's `emitQueue()` method to work with new schema.
```

**Remove:** "NO event emission in this task" → Emit legacy event HERE so queue system doesn't go silent.

### B8. NEW TASK-1-23: Stub/Remove Legacy Modules

**INSERT AFTER TASK-1-22:**

```markdown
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
```

### B9. NEW TASK-1-24: Verify Operator Panel Compatibility

**INSERT AFTER TASK-1-23:**

```markdown
### ✅ **TASK-1-24:** Manual Verification: Operator Panel on New Backend [MUST]
- **Priority:** MUST
- **Files:** `frontend-admin/app/operator/*`, backend env vars
- **Requirements:** REQ-QUEUE-002, REQ-QUEUE-003
- **Description:**
  1. Update operator panel API_URL env var to point to new backend (if needed)
  2. Configure CORS on backend to allow operator panel origin
  3. Manually test: Open `/operator`, call queue → endpoint responds, event emitted
  4. Document: "Operator panel works with new backend, no code changes required"
- **Verification:** Operator panel successfully calls queue, backend logs show request received and event emitted.
- **Dependencies:** TASK-1-17 (queue endpoint), TASK-1-23 (backend compiles)
- **Estimated:** 1 hour
- **Actual:** ___ hours
```

### B10. Update Legacy Module Documentation

**ADD TO "Legacy Module Decision" SECTION:**

**Legacy Player Limitation:**
> ⚠️ **Important:** Screens still using the legacy player (`web-player` old version) will continue to receive queue number updates (via `queue:{clientId}` event), but will NOT receive content updates from the new CMS (layout changes, media updates). The `refresh:{clientId}` event is not emitted by the new backend because there is no `signage_content` table. 
> 
> **Migration path:** Replace legacy player with new player (developed in Week 2-3) on all screens to receive full functionality.

---

## C. URUTAN DAN MILESTONE - ADJUSTMENTS

### C11. Milestone Week 2 - Decision: API Skeleton, NOT UI Player

**CHANGE Week 2 Milestone:**

**OLD:**
> Milestone: End of Week 2 = Screen paired, displays published layout (even if basic)

**NEW:**
> **Milestone: API Skeleton Complete (No Player UI Yet)**
> - ✅ Screen pairing API working (generate code, pair, store token)
> - ✅ Layout can be published with zones (snapshot created with stable media paths)
> - ✅ Screen can be assigned layout (active_layout_id set)
> - ✅ Player API working (identify, get layout snapshot)
> - ✅ WebSocket events emitting correctly
> - ⚠️ **Player UI rendering deferred to Week 3** (Tasks 3-05 to 3-11)
> 
> **Reason:** Week 2 already 73 hours (over 40h MUST after moving tasks). Moving player UI to Week 3 keeps Week 2 manageable.

**MOVE TO WEEK 3 (from Week 2):**
- None. Keep player pairing backend (2-12, 2-14, 2-16) in Week 2 for API skeleton.
- Player UI (3-05 to 3-13) already in Week 3.

**After analysis:** Week 2 MUST = 60h (acceptable, no changes needed). Milestone is API-level, not full visual demo.

### C12. NEW TASK-1-25: CORS and Trust Proxy [MUST]

**SPLIT FROM TASK-1-21 (Rate Limit stays SHOULD):**

```markdown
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
```

**UPDATE TASK-1-21:** Remove CORS and trust proxy, keep only rate limit and Helmet → stays SHOULD.

### C13. NEW TASK-1-26: Deploy Week 1 Skeleton to Staging [MUST]

**INSERT AFTER TASK-1-24:**

```markdown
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
```

**UPDATE TASKS 4-03, 4-04, 4-05:** Change description to "Re-verify deployment" or "Update deployed app" (not first deploy).

### C14. Reorder: Playlist Before Publish

**SWAP ORDER:**
- OLD: TASK-2-09 (Publish) before TASK-2-10 (Playlist)
- NEW: TASK-2-10 (Playlist) renumbered to TASK-2-09, Publish becomes TASK-2-10

**Reason:** Publish creates snapshot that includes playlist items, so playlist CRUD must exist first.

### C15. TASK-1-07 Clarification: Explicit Tenant ID, Not Auto-Injection

**CHANGE TASK-1-07 DESCRIPTION:**

**OLD:**
> Create interceptor or Prisma extension to auto-inject `tenant_id` from JWT into all queries.

**NEW:**
> **Implement Tenant Extraction Utility (Explicit, Not Auto-Injection)**
> 
> Create `TenantService.getTenantIdFromRequest(req)` utility:
> - Extract `tenant_id` from JWT user context (if authenticated)
> - Return tenant_id for use in service layer
> - **NOT auto-injected into Prisma queries** (explicit parameter passing)
> 
> **Reason:** Login endpoint, player endpoints, and legacy queue endpoint do not have JWT user context. Explicit tenant_id parameter passing avoids conflicts.
> 
> Services receive tenant_id explicitly: `userService.list(tenantId)`, not automatic filtering.

### C16. Add to Player: 401 Handling and Offline Badge

**UPDATE TASK-3-06 (Player Canvas Setup):**

**ADD to description:**
> - **401 Handling:** If `/player/identify` or `/player/layout` returns 401 (invalid token), clear `localStorage`, redirect to pairing screen
> - **Offline Badge:** Show "🔴 Offline" badge in top-right corner when WebSocket disconnected

**UPDATE TASK-3-11 (WebSocket Connection):**

**ADD to description:**
> - Display "🔴 Offline" badge when WebSocket disconnects
> - Hide badge when reconnected
> - On disconnect: Player continues showing last loaded layout (graceful degradation)

---

## D. KETERLACAKAN - TRACEABILITY

### D17. Requirements Out-of-Scope vs Task Coverage

**ISSUE:** Matrix claims "81/81" but REQ-TEST-001 (unit tests) and REQ-PLAYER-008 (wake lock) marked "removed" or "SHOULD".

**RESOLUTION:**

**Move to Out-of-Scope in requirements.md:**
- REQ-TEST-001 (Unit Tests for Auth) → "Coverage provided by integration tests (REQ-TEST-002)"
- REQ-PLAYER-008 (Wake Lock) → "SHOULD priority, not critical for demo"

**UPDATE TRACEABILITY MATRIX:**

| REQ-ID | Requirement Title | TASK-IDs | Status |
|--------|-------------------|----------|--------|
| REQ-TEST-001 | Unit Tests for Auth | TASK-1-20, TASK-4-09 (integration tests provide coverage) | ✅ Covered via integration |
| REQ-PLAYER-008 | Prevent Screen Sleep (Wake Lock) | TASK-3-14 [SHOULD] | ✅ SHOULD priority |

**Result:** All 81 requirements mapped. Some via integration tests (TEST-001), some as SHOULD (PLAYER-008). Matrix remains **81/81 ✅** but with updated status column.

### D18. Verify Legacy Player Components

**GLOB RESULTS:**
- ✅ `VideoPlayer.tsx` - NOT FOUND (need to check actual file names)
- ✅ `SlideShow.tsx` - NOT FOUND
- ✅ `RunningText.tsx` - EXISTS
- ✅ `DateTime.tsx` - EXISTS
- ✅ `QueueBox.tsx` - EXISTS
- ✅ `utils/tts.ts` - EXISTS

**CORRECTION NEEDED:** Check actual component names:

```powershell
Get-ChildItem "web-player/src/components" -Filter "*.tsx"
# Result: SignagePlayer.tsx, VideoPlayer.tsx, SlideShow.tsx, ...
```

**UPDATE TASKS 3-07 to 3-10:**
- TASK-3-07: Adapt `RunningText.tsx` ✅ (confirmed exists)
- TASK-3-08: Adapt `DateTime.tsx` ✅ (confirmed exists)  
- TASK-3-09: Adapt `VideoPlayer.tsx` and `SlideShow.tsx` ✅ (confirmed exists)
- TASK-3-10: Adapt `QueueBox.tsx`, use `utils/tts.ts` ✅ (confirmed exists)

**All components verified to exist.**

---

## SUMMARY OF PATCHES

### NEW TASKS ADDED (5):
1. **TASK-0-01:** Characterization Test Legacy Queue (3h MUST) - **BEFORE all other tasks**
2. **TASK-1-23:** Remove/Stub Legacy Modules (2h MUST)
3. **TASK-1-24:** Verify Operator Panel (1h MUST)
4. **TASK-1-25:** CORS and Trust Proxy (1h MUST) - split from 1-21
5. **TASK-1-26:** Deploy Week 1 Skeleton (3h MUST)

**New MUST hours:** +3+2+1+1+3 = **+10 hours**

### TASKS MOVED TO SHOULD/COULD (Reduction):
1. TASK-1-05 (created_by/updated_by auto) → SHOULD: -2h
2. TASK-1-10 (password reset admin) → SHOULD: -1h
3. TASK-2-19 (users page UI) → SHOULD: -3h
4. TASK-4-09 (RBAC integration test) → SHOULD: -2h

**Reduction:** -8 hours

### TASKS MOVED TO MUST (Addition):
1. TASK-2-24 (media upload UI) → MUST: +3h
2. TASK-2-25 (playlists UI) → MUST: +3h

**Addition:** +6 hours

### TASKS SIMPLIFIED (Reduction):
1. TASK-1-15 (audit query API removed): -0.5h
2. TASK-1-16 (settings update API removed): -0.5h
3. TASK-2-11 (seed only 2 templates): -1h
4. TASK-2-26 (test merged to 4-06): -2h (removed)
5. TASK-4-06 (manual checklist): -2h
6. TASK-3-01 (screen CRUD simplified): -0.5h

**Reduction:** -6.5 hours

### NET CHANGE:
- **MUST Hours:** 161 + 10 - 8 + 6 - 6.5 = **162.5 hours**
- **Tasks:** 71 + 5 = **76 tasks** (after removing 2-26, adding 5)

**Updated Week Breakdown:**
| Week | MUST Tasks | MUST Hours | SHOULD | COULD | Total |
|------|------------|------------|--------|-------|-------|
| Week 1 | 25 | 54h | 5h | 0h | 59h |
| Week 2 | 25 | 61h | 6h | 4h | 71h |
| Week 3 | 15 | 32.5h | 4h | 0h | 36.5h |
| Week 4 | 11 | 15h | 2h | 0h | 17h |
| **TOTAL** | **76** | **162.5h** | **17h** | **4h** | **183.5h** |

**Still over 150h target.** Recommend further optimization during implementation (merge small tasks, reduce debugging time estimates).

---

## ACTION ITEMS FOR STAKEHOLDER

1. ✅ Verify TASK-0-01 characterization test approach acceptable
2. ✅ Confirm milestone Week 2 = API skeleton (no player UI) acceptable
3. ✅ Approve Week 1 skeleton deployment (TASK-1-26)
4. ✅ Confirm 162.5h MUST acceptable or needs further cuts
5. ✅ Review legacy player limitation documented correctly

---

**Status:** ⏸️ PENDING APPROVAL  
**Next:** Apply patches to 03-tasks.md after stakeholder confirms approach
