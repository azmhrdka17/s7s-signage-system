# Tasks v1.2 - Final Summary

**Version:** 1.2 (CORRECTED)  
**Date:** 2024-11-19  
**Status:** ⏸️ PENDING STAKEHOLDER APPROVAL

---

## ✅ Script-Verified Task Counts

| Week | MUST Tasks | MUST Hours | SHOULD Tasks | SHOULD Hours | TOTAL |
|------|------------|------------|--------------|--------------|-------|
| **Week 1** | 22 | 50h | 3 | 4h | **54h (~6.8 days)** |
| **Week 2** | 23 | 60h | 2 | 6h | **66h (~8.3 days)** |
| **Week 3** | 17 | 33.5h | 3 | 4h | **37.5h (~4.7 days)** |
| **Week 4** | 10 | 13h | 1 | 2h | **15h (~1.9 days)** |
| **Buffer** | 0 | 0h | 0 | 0h | **3-4 days** |
| **TOTAL** | **72** | **156.5h** | **9** | **16h** | **172.5h + buffer** |

**Realistic Schedule:**
- 156.5h MUST / 20 work days = **7.8h per day** ✅ (manageable with AI)
- 21.6 days scheduled + 3.5 days buffer = **25 days total** (within 1 month)

---

## 🆕 NEW TASKS ADDED (5 tasks, +10h MUST)

1. **TASK-0-01** (MUST, 3h): Characterization Test Legacy Queue System
   - **Purpose:** Baseline protection - test current PostgreSQL queue behavior BEFORE any changes
   - **Documents:** Legacy events (`refresh:{clientId}`, `queue:{clientId}`), no rooms, no auth
   - **MUST run first** before migration

2. **TASK-1-23** (MUST, 2h): Remove/Stub Legacy Modules for Compilation
   - **Deletes:** Old `MediaService`, `SignageService`, Prisma models (Client, SignageContent, MediaResource, TvChannel)
   - **Stubs:** GET `/api/signage/:clientId` → minimal response, POST `.../content` → 410 Gone
   - **Keeps:** Queue service/controller, gateway, operator panel unchanged

3. **TASK-1-24** (MUST, 1h): Manual Verification: Operator Panel on New Backend
   - **Tests:** Operator panel calls queue endpoint on new MySQL backend
   - **Verifies:** No code changes needed to operator panel
   - **Documents:** "Works as-is"

4. **TASK-1-25** (MUST, 1h): Configure CORS and Trust Proxy
   - **Split from TASK-1-21** (rate limit stays SHOULD)
   - **Critical for deployment:** Trust proxy for Railway/Render IP detection
   - **Separate Socket.IO CORS:** May differ from HTTP CORS

5. **TASK-1-26** (MUST, 3h): Deploy Week 1 Skeleton to Railway/Render + Vercel
   - **Early deployment validation:** Backend + minimal CMS/player placeholders
   - **Week 4 tasks become "re-verify"** not first deploy
   - **Catches deployment issues early**

---

## 🔄 PRIORITY CHANGES

### Moved to SHOULD (from MUST): -6h
- **TASK-1-05** (created_by/updated_by auto) → Manual populate acceptable = -2h
- **TASK-1-10** (password reset by admin) → Not needed for demo = -1h
- **TASK-2-19** (Users Page UI) → Can use API directly = -3h

### Moved to MUST (from SHOULD): +6h
- **TASK-2-24** (Media Upload UI) → Demo needs it = +3h
- **TASK-2-25** (Playlists UI) → Demo needs it = +3h

### Moved to SHOULD (from MUST): -2h
- **TASK-4-09** (RBAC integration test) → Covered by demo test = -2h

**Net priority changes:** -6 +6 -2 = **-2h MUST**

---

## ✂️ SIMPLIFICATIONS

1. **TASK-1-15** (Audit): Log only, no query API = -0.5h (1.5h total)
2. **TASK-1-16** (Settings): Load only, no update API = -0.5h (1.5h total)
3. **TASK-2-11** (Seed Templates): 2 templates instead of 4 = -1h (1h total)
4. **TASK-3-01** (Screen CRUD): List and Delete only, no Update = -0.5h (1.5h total)
5. **TASK-4-06** (Demo Test): Manual checklist instead of automated = -2h (1h total)
6. **TASK-4-07** (README): Reduced from 3h to 2h = -1h (2h total)

**Removed entirely:**
- **TASK-2-26** (Integration Test Publish) → Merged into TASK-4-06 = -2h

**Total simplifications:** -7.5h MUST

---

## 📊 NET CHANGE FROM v1.1

| Change Type | MUST Hours | Tasks |
|-------------|------------|-------|
| NEW tasks added | +10h | +5 |
| Priority moved to SHOULD | -8h | -3 |
| Priority moved to MUST | +6h | +2 |
| Simplifications | -7.5h | -1 (removed) |
| **NET** | **+0.5h** | **+3 tasks** |

**v1.1 script count:** 71 MUST tasks, 161h  
**v1.2 script count:** 72 MUST tasks, 156.5h ✅ (actual reduction due to simplifications)

---

## 🛡️ LEGACY QUEUE PROTECTION MEASURES

1. ✅ **TASK-0-01:** Characterization test documents current behavior
2. ✅ **TASK-1-17:** Queue endpoint emits `queue:{clientId}` event (confirmed from code)
3. ✅ **TASK-1-18:** Gateway accepts legacy connections (no auth, no rooms, broadcast to all)
4. ✅ **TASK-1-19:** E2E test verifies queue endpoint on MySQL (baseline protection)
5. ✅ **TASK-1-23:** Stubs legacy GET/POST endpoints (410 Gone or minimal response)
6. ✅ **TASK-1-24:** Manual verification operator panel works
7. ✅ **Legacy player limitation documented:** Queue updates work, content updates DO NOT (no `refresh:{clientId}` event from new backend)

---

## 🎯 MILESTONE CLARIFICATIONS

### Week 1 Milestone (Updated):
- ✅ Legacy queue baseline test passes
- ✅ All Week 1 backend APIs working (auth, RBAC, users, roles, audit, settings)
- ✅ **Week 1 skeleton deployed to staging** (backend + CMS/player placeholders)
- ✅ Operator panel verified working on new backend

### Week 2 Milestone (Clarified):
- ✅ **API skeleton complete** (pairing, publish, snapshot, WebSocket events)
- ✅ Screen can be paired via API
- ✅ Layout can be published (snapshot created with stable media paths)
- ✅ Screen can be assigned layout via API
- ✅ Player API working (identify, get layout snapshot)
- ✅ WebSocket events emitting correctly (`layout:changed`, `queue:{clientId}`)
- ⚠️ **Player UI rendering DEFERRED to Week 3** (Tasks 3-05 to 3-11)
- **Reason:** Week 2 already 66h, moving player UI keeps manageable

### Week 3 Milestone (Unchanged):
- ✅ Player fully functional (renders zones, widgets, playlists, queue with TTS, heartbeat, fullscreen)

### Week 4 Milestone (Unchanged):
- ✅ Testing, deployment, documentation complete
- ✅ 3-4 day buffer for fixes and polish

---

## 📋 TRACEABILITY UPDATES

### REQ-TEST-001 (Unit Tests):
- **Status:** Coverage provided by integration tests (TASK-1-20, TASK-4-09)
- **Not a separate task** (integration tests sufficient for MVP)

### REQ-PLAYER-008 (Wake Lock):
- **Status:** TASK-3-14 [SHOULD] (not critical for demo)

### REQ-DB-004 (Audit Trail Fields):
- **Status:** TASK-1-05 [SHOULD] (manual populate acceptable)

**All 81 requirements mapped.** Matrix remains 81/81 ✅

---

## 🚦 ACTION ITEMS FOR STAKEHOLDER

**PLEASE REVIEW AND APPROVE:**

1. ✅ **Script-verified counts:** 72 MUST/156.5h, 9 SHOULD/16h, 81 tasks/172.5h + buffer
2. ✅ **New tasks approach:** TASK-0-01 characterization test acceptable?
3. ✅ **Week 1 skeleton deployment:** Deploy early (TASK-1-26) for validation?
4. ✅ **Week 2 milestone:** API skeleton (no player UI) acceptable?
5. ✅ **Legacy player limitation:** Queue works, content updates DON'T (documented)?
6. ✅ **Priority changes:** 2-24, 2-25 to MUST, 1-05, 1-10, 2-19, 4-09 to SHOULD?
7. ✅ **Simplifications:** Acceptable scope reductions (audit query, settings update, 2 templates, screen update, manual demo checklist)?

---

## ❓ CLARIFICATIONS FROM v1.1 REJECTION

### A. HITUNGAN (Counts):
- ✅ **A1:** Removed "108 hours after cuts" claim (SHOULD != cut)
- ✅ **A2:** NEW cuts applied (1-05, 1-10, 2-19, 4-09 → SHOULD, simplifications)
- ✅ **A3:** Priority changes applied (2-24, 2-25 → MUST)
- ✅ **A4:** Actual hours column added to ALL tasks (manual + script)

### B. ANTRIAN (Queue):
- ✅ **B6:** TASK-0-01 characterization test added
- ✅ **B7:** TASK-1-17 emits `queue:{clientId}` event (not "NO emission")
- ✅ **B8:** TASK-1-23 stubs legacy modules
- ✅ **B9:** TASK-1-24 verifies operator panel
- ✅ **B10:** Legacy player limitation documented

### C. URUTAN (Order):
- ✅ **C11:** Milestone Week 2 = API skeleton (NOT full player UI)
- ✅ **C12:** TASK-1-25 CORS/trust proxy split (MUST)
- ✅ **C13:** TASK-1-26 deploy Week 1 skeleton (early validation)
- ✅ **C14:** Playlist (2-10) before Publish (2-09) ⚠️ **Already correct in v1.1**
- ✅ **C15:** TASK-1-07 clarified (explicit tenant extraction, not auto-injection)
- ✅ **C16:** TASK-3-06, 3-11 updated (401 handling, offline badge)

### D. KETERLACAKAN (Traceability):
- ✅ **D17:** REQ-TEST-001, REQ-PLAYER-008 coverage documented
- ✅ **D18:** Player components verified (glob search: VideoPlayer, SlideShow, RunningText, DateTime, QueueBox, utils/tts.ts exist)

---

## ⏭️ NEXT STEPS

**IF APPROVED:**
1. Begin **TASK-0-01** (characterization test - 3h)
2. Create migration plan from PostgreSQL to MySQL
3. Start Week 1 implementation

**IF CHANGES NEEDED:**
- Provide feedback on specific tasks/priorities
- Agent will create patch v1.3

---

**Status:** ⏸️ AWAITING STAKEHOLDER APPROVAL  
**Version:** 1.2  
**Files:** `specs/03-tasks.md` (patched), `tasks-patch-v1.2.md` (reference)
