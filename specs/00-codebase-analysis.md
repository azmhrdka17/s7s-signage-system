# 📊 Codebase Analysis - S7S Digital Signage System

**Date:** 2024-11-19  
**Analyst:** Kiro AI  
**Purpose:** Foundational analysis for major upgrade to production-ready CMS + Player system

---

## 🎯 Executive Summary

**Current State:** Working prototype of Digital Signage + Queue system with basic features  
**Target State:** Production-ready, commercial-grade CMS with full RBAC, multi-tenant, advertising management, and enterprise features  
**Risk Level:** HIGH (major rewrite required, database migration from PostgreSQL to MySQL, significant architectural changes)  
**Estimated Effort:** Large (3-6 months for full implementation)

---

## 📁 Current Project Structure

```
s7s-signage-system/
├── backend/              # NestJS API (15 TypeScript files)
│   ├── src/
│   │   ├── media/        # File upload & media management
│   │   ├── prisma/       # Prisma ORM service
│   │   ├── queue/        # Queue calling system
│   │   ├── signage/      # Signage content management
│   │   └── websocket/    # WebSocket gateway
│   ├── prisma/
│   │   └── schema.prisma # Current: PostgreSQL
│   └── uploads/          # Local file storage
├── frontend-admin/       # Next.js Admin + Operator
│   └── app/
│       ├── admin/        # Content management UI
│       ├── layout-editor/# Basic layout editor
│       └── operator/     # Queue operator panel
└── web-player/           # React player (Vite)
    └── src/
        ├── components/   # Player UI components
        └── utils/        # TTS, etc.
```

---

## 🗄️ Current Database Schema (PostgreSQL/Prisma)

### Existing Tables:

```prisma
Client {
  id                String          @id
  description       String
  activeTemplateId  String?
  activeChannelId   Int?
  signageContent    SignageContent? // 1:1
  queueSlots        QueueSlot[]     // 1:N
  createdAt         DateTime
  updatedAt         DateTime
}

SignageContent {
  id            String   @id @default(uuid())
  clientId      String   @unique
  videoUrls     String   // JSON array
  slideUrls     String   // JSON array
  runningText   String
  scheduleTable String   // JSON array
  backgroundUrl String
  layoutConfig  String   // JSON (recently added)
  videoMode     String   // "video" | "slideshow"
  slideDuration Int
  createdAt     DateTime
  updatedAt     DateTime
}

QueueSlot {
  id            Int      @id @default(autoincrement())
  clientId      String
  slotNumber    Int      // 1-5
  loketName     String
  currentNumber String
  updatedAt     DateTime
  
  @@unique([clientId, slotNumber])
}

MediaResource {
  id        String   @id @default(uuid())
  filename  String
  url       String
  type      String   // "VIDEO" | "IMAGE"
  duration  Int?
  createdAt DateTime
}

TvChannel {
  id        Int      @id @default(autoincrement())
  code      Int      @unique
  name      String
  createdAt DateTime
}
```

**Analysis:**
- ❌ No authentication/user management
- ❌ No RBAC (roles/permissions)
- ❌ No multi-tenant support
- ❌ No audit logging
- ❌ No versioning
- ❌ Hardcoded layout (5 queue slots)
- ❌ Simple content model (not extensible)
- ✅ Basic WebSocket for real-time updates
- ✅ Simple queue system working
- ⚠️ Using PostgreSQL (requirement: MySQL)

---

## 🔌 Current API Endpoints

### Media Module (`/api/media`)
- `POST /upload` - Upload single file (multer, local storage)
- No list, delete, or management endpoints

### Signage Module (`/api/signage/:clientId`)
- `GET /` - Get signage config
- `POST /content` - Update content (emits WebSocket `refresh`)

### Queue Module (`/api/signage/:clientId/queue`)
- `POST /call` - Call queue number (emits WebSocket `queue`)

**Analysis:**
- ❌ No versioning (`/v1`)
- ❌ No authentication guards
- ❌ No validation/DTO
- ❌ No Swagger documentation
- ❌ No pagination, filtering, or search
- ✅ Basic CRUD operations work
- ✅ WebSocket integration present

---

## 🎨 Current Frontend Architecture

### Admin CMS (`frontend-admin`)
- **Framework:** Next.js 14 (App Router)
- **Styling:** Tailwind CSS
- **State:** React useState (no global state management)
- **Data Fetching:** Native fetch (no library)
- **Routes:**
  - `/admin` - Content management (upload, publish)
  - `/operator` - Queue operator panel
  - `/layout-editor` - Basic visual layout editor (new)

**Analysis:**
- ❌ No authentication/login
- ❌ No role-based UI
- ❌ No form validation library
- ❌ No data fetching library (TanStack Query, SWR)
- ❌ No i18n
- ❌ No design system/component library
- ✅ Basic Tailwind setup
- ✅ WebSocket client (socket.io-client)
- ⚠️ Manual inline styles (not scalable)

### Web Player (`web-player`)
- **Framework:** React 18 + Vite
- **Real-time:** Socket.IO client
- **TTS:** Web Speech API
- **Features:**
  - Auto-scale to screen resolution
  - 5 hardcoded queue boxes
  - Video player with loop
  - Slideshow component
  - Running text
  - Date/time widget
  - WebSocket listener for updates

**Analysis:**
- ❌ No offline cache (Service Worker)
- ❌ No auto-fullscreen (requires manual F11)
- ❌ No auto-start/kiosk mode
- ❌ No pre-loading next media
- ❌ No error recovery/self-healing
- ❌ Hardcoded layout coordinates
- ✅ Basic real-time update works
- ✅ TTS (dengan bug yang sudah diperbaiki)
- ⚠️ Not production-ready for 24/7 operation

---

## 🔐 Current Security Status

### Authentication & Authorization
- ❌ **NO AUTHENTICATION** - Endpoints open to public
- ❌ No JWT, no sessions, no cookies
- ❌ No password hashing
- ❌ No rate limiting
- ❌ No CSRF protection
- ❌ No role-based access control

### Input Validation
- ⚠️ Basic file type checking (multer filter)
- ❌ No DTO validation (class-validator)
- ❌ No sanitization for HTML/URL inputs
- ❌ No size limits enforcement beyond multer

### Data Security
- ❌ No encryption at rest
- ❌ No audit logging
- ❌ Secrets in .env (acceptable if not committed)
- ⚠️ CORS set to `*` (too permissive for production)

### File Upload Security
- ⚠️ Local storage only (not scalable)
- ❌ No virus scanning
- ❌ No content validation beyond MIME type
- ❌ Predictable file naming pattern

**Risk Assessment:** 🔴 **CRITICAL**  
System is currently **NOT PRODUCTION-READY** from security standpoint.

---

## ⚡ Current Performance & Scalability

### Backend
- ✅ NestJS (good foundation)
- ❌ No caching (Redis)
- ❌ No queue system (BullMQ) for heavy tasks
- ❌ Local file storage (not horizontally scalable)
- ⚠️ SQLite mentioned in some docs, but schema shows PostgreSQL
- ❌ No connection pooling config visible
- ❌ No health check endpoints

### Frontend
- ✅ Next.js 14 on Vercel (good)
- ❌ No ISR/SSG optimization
- ❌ No image optimization pipeline
- ❌ No code splitting strategy visible
- ❌ Player not optimized for 24/7 (memory leaks possible)

### Database
- Current: PostgreSQL (via Prisma)
- Target: MySQL (requires migration)
- ❌ No indexes on frequently queried fields
- ❌ No partitioning strategy for logs
- ❌ No data retention/archival policy

---

## 🧪 Current Testing Status

### Backend
- ❌ No unit tests found
- ❌ No integration tests
- ❌ No e2e tests
- ❌ No test configuration

### Frontend
- ❌ No component tests
- ❌ No E2E tests (Playwright/Cypress)
- ❌ No test coverage reports

**Coverage:** 0%  
**Risk:** 🔴 **HIGH** - Any refactor will be risky

---

## 📦 Current Dependencies

### Backend (Notable)
- `@nestjs/*` v10.3.0 ✅ Latest
- `@prisma/client` v5.8.0 ✅ Latest
- `socket.io` v4.6.1 ✅
- `multer` v1.4.5 ✅
- ❌ Missing: `class-validator`, `class-transformer`, `@nestjs/jwt`, `@nestjs/passport`, `bcrypt`/`argon2`, `@nestjs/swagger`, `@nestjs/config`, `bull`/`bullmq`

### Frontend Admin
- `next` v14.0.4 ✅
- `react` v18.2.0 ✅
- `tailwindcss` v3.3.6 ✅
- `socket.io-client` v4.6.1 ✅
- ❌ Missing: `react-hook-form`, `zod`, `@tanstack/react-query`, `next-intl`, design system lib

### Player
- `react` v18 ✅
- `vite` ✅
- `socket.io-client` ✅
- ❌ Missing: Workbox (Service Worker), drag-drop libs

---

## 🚨 Critical Gaps vs Requirements

### Must Fix Before Production:
1. ❌ **Authentication System** (0% → 100% new)
2. ❌ **RBAC System** (0% → 100% new)
3. ❌ **Multi-tenant Architecture** (0% → 100% new)
4. ❌ **Database Migration** (PostgreSQL → MySQL + complete redesign)
5. ❌ **Audit Logging** (0% → 100% new)
6. ❌ **API Security** (guards, validation, rate limiting)
7. ❌ **Testing Infrastructure** (0% coverage)
8. ❌ **Deployment Pipeline** (CI/CD, staging, rollback)

### Major Features to Add:
1. ❌ **Dynamic Layout Engine** (current: 5 hardcoded boxes)
2. ❌ **Media Type Registry/Plugin System** (current: 2 types hardcoded)
3. ❌ **Advertising Management** (scheduler, campaigns, billing)
4. ❌ **Dashboard & Monitoring** (screen status, heartbeat, alerts)
5. ❌ **Player Improvements** (offline-first, auto-fullscreen, kiosk mode, self-healing)
6. ❌ **Approval Workflow** (content/ad approval)
7. ❌ **Reporting System** (proof of play, analytics)
8. ❌ **i18n** (ID + EN)

---

## 💡 Recommended Migration Strategy

### Phase 0: Foundation (CRITICAL - Do First)
**Estimated:** 3-4 weeks

1. **Database Migration**
   - Design new MySQL schema (40+ tables)
   - Write migration scripts
   - Set up seed data
   - **CRITICAL:** Backup existing data, write migration tool for `Client`, `QueueSlot`, `SignageContent`

2. **Authentication & RBAC**
   - User management (CRUD)
   - JWT auth (access + refresh tokens)
   - Dynamic roles/permissions (database-driven)
   - Guards for all endpoints
   - Seed default roles: Editor, Monitor, Supervisor, Super Admin

3. **API Hardening**
   - DTO validation (class-validator)
   - Swagger docs
   - API versioning (`/api/v1`)
   - Error handling middleware
   - Rate limiting
   - Logging (Winston/Pino)

4. **Testing Setup**
   - Jest config (unit tests)
   - Supertest (integration)
   - Test database setup
   - CI/CD pipeline (GitHub Actions)

**Deliverable:** Secure, tested foundation. Queue system still works. No new features yet.

---

### Phase 1-8: Feature Development
(Detailed plan in `requirements.md` and `design.md` after approval)

---

## ⚠️ Breaking Changes Required

### Database
- **BREAKING:** Complete schema redesign
- **BREAKING:** PostgreSQL → MySQL
- Migration tool MUST be provided for existing data

### API
- **BREAKING:** All endpoints now require authentication
- **BREAKING:** Endpoint structure changes (`/api/v1/...`)
- **BREAKING:** `Client` model renamed to `Tenant` (or keep for backwards compat?)
- **NON-BREAKING:** Existing endpoints can be versioned and kept for transition

### Frontend
- **BREAKING:** All pages require login
- **BREAKING:** Menu visibility based on permissions
- **NON-BREAKING:** UI can progressively enhance

### Player
- **NON-BREAKING:** Player can remain backwards compatible with token auth
- **MINOR BREAKING:** Layout coordinates now from database, not hardcoded

---

## 🎯 Compatibility Plan: Queue System

**CRITICAL REQUIREMENT:** Queue calling system MUST continue working throughout migration.

### Strategy:
1. **Isolate Queue Module:** Keep existing `queue/` module untouched initially
2. **Versioned Endpoints:** 
   - Old: `/api/signage/:clientId/queue/call` (keep working)
   - New: `/api/v1/tenants/:tenantId/queue/call` (new auth-protected)
3. **Gradual Migration:**
   - Phase 0: Queue works as-is
   - Phase 3: Add authentication to queue endpoints (optional JWT for backwards compat)
   - Phase 5: Migrate queue UI to new RBAC-aware components
4. **Testing:** Automated tests for queue calling before/after each phase

---

## 📊 Risk Assessment

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Data loss during DB migration | 🔴 Critical | Medium | Automated backup, rollback plan, dry-run migrations |
| Queue system breaks | 🔴 Critical | Medium | Isolate module, version endpoints, extensive testing |
| Scope creep (too many features) | 🟡 High | High | Phased approach, strict approval gates |
| Timeline overrun | 🟡 High | High | MVP per phase, weekly checkpoints |
| Security vulnerabilities | 🔴 Critical | Medium | Security audit per phase, OWASP checklist |
| Performance degradation | 🟡 High | Medium | Load testing, monitoring, caching strategy |
| Team capacity | 🟡 High | Medium | Clear task breakdown, pair programming on critical paths |

---

## ✅ Existing Strengths to Preserve

1. ✅ **WebSocket Real-time Updates** - Working well, keep architecture
2. ✅ **TTS Integration** - Queue calling voice works (after recent fixes)
3. ✅ **Prisma ORM** - Good choice, keep (but schema redesign needed)
4. ✅ **Next.js + NestJS Stack** - Solid foundation
5. ✅ **Vercel Deployment** - Frontend already deployed successfully
6. ✅ **TypeScript Throughout** - Type safety will help refactor

---

## 🎓 Technical Debt Summary

### High Priority (Fix Now)
- No authentication/authorization
- No input validation
- No testing
- Hardcoded layouts
- No audit logs
- No monitoring

### Medium Priority (Fix Soon)
- Database schema not normalized
- No caching strategy
- File storage not scalable
- No i18n
- No design system

### Low Priority (Can Defer)
- Code documentation
- Performance optimization (premature)
- Advanced analytics

---

## 📝 Next Steps

1. ✅ **THIS DOCUMENT** - Codebase analysis complete
2. ⏭️ **requirements.md** - Write EARS-format requirements (WHEN...THE SYSTEM SHALL...)
3. ⏭️ **design.md** - Architecture, ERD, API contracts, data flow
4. ⏭️ **tasks.md** - Granular task breakdown per phase
5. ⏭️ **Implementation** - After all specs approved

**STOP HERE.** Present this analysis to stakeholder for review and confirmation before proceeding.

---

## 🤔 Key Questions for Stakeholder

Before writing `requirements.md`, please confirm:

1. **Database:** Confirm MySQL required (not PostgreSQL)? Which version (5.7, 8.0+)?
2. **Existing Data:** How critical is migrating existing `Client`, `QueueSlot`, `SignageContent` data? (affects migration complexity)
3. **Queue System:** Confirm queue calling MUST work throughout migration (zero downtime requirement)?
4. **Timeline:** What is acceptable delivery timeline for MVP (Phase 0 + Phase 1)? 
5. **Team:** How many developers? (affects parallelization strategy)
6. **Budget:** Any budget for third-party services (Redis, S3, monitoring)?
7. **Priority:** If timeline is tight, which features can be deferred? (e.g., weather widget, QR code, advanced reporting)

---

**Analysis Status:** ✅ COMPLETE  
**Next Document:** requirements.md (pending stakeholder approval)  
**Estimated Time to Requirements:** 4-6 hours (after confirmation)

