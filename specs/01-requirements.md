# 📋 Requirements Specification - S7S CMS Digital Signage (Month 1 MVP)

**Version:** 1.1  
**Date:** 2024-11-19  
**Timeline:** 1 month (4 weeks)  
**Format:** EARS (Event-Action-Response-Specification)  
**Status:** ⏸️ PENDING APPROVAL

---

## 🎯 Scope Definition

### In-Scope (Month 1 MVP)
✅ Authentication (JWT) & RBAC dinamis  
✅ User management  
✅ Media library (image, video)  
✅ Layout engine & drag-drop editor  
✅ Player (pairing, render, auto-run, fullscreen, WebSocket)  
✅ 5 media types: Image, Video, Running Text, Date/Time, Queue Widget  
✅ Dashboard (screen status, heartbeat ON/OFF)  
✅ Audit log dasar  
✅ Queue system compatibility (must keep working)  
✅ Foundation for multi-tenant (tenant_id, filtered queries)  
✅ i18n structure (Bahasa Indonesia only for content)

### Out-of-Scope (Deferred Post-Month 1)
❌ Advertising management & scheduler  
❌ Full multi-tenant UI (tenant switcher, isolation)  
❌ White-label & theming per tenant  
❌ License/package limits  
❌ PDF, RSS, Browser/iFrame, Weather, QR, Audio widgets  
❌ Offline cache (Service Worker) in player  
❌ Live screenshot from player  
❌ Location map view  
❌ Email/webhook alerts  
❌ Per-role permission editor UI  
❌ English translation (i18n structure prepared, ID content only)  
❌ Billing & tariff system  
❌ Approval workflow for content  

---

## 📐 Format: EARS Requirements

**Pattern:**  
```
WHEN [trigger/event/condition]  
THE SYSTEM SHALL [action/behavior]  
[WITH RESPONSE/CONSTRAINT] (optional)
```

---

## 🗄️ Database Design Constraints

**Maximum 18 tables for MVP:**

### CORE TABLES (11):
1. `users` (tenant_id)
2. `roles` (tenant_id)
3. `permissions` (global)
4. `user_roles` (join table)
5. `role_permissions` (join table)
6. `tenants` (global)
7. `refresh_tokens` (global, user_id reference)
8. `audit_logs` (tenant_id)
9. `settings` (global/tenant scope)
10. `media_assets` (tenant_id)
11. `media_types` (global registry)

### LAYOUT TABLES (4):
12. `layouts` (tenant_id)
13. `layout_zones` (references layout)
14. `playlists` (tenant_id)
15. `playlist_items` (references playlist)

### SCREEN & QUEUE TABLES (3):
16. `screens` (tenant_id)
17. `screen_pairing_codes` (tenant_id)
18. `queue_slots` (tenant_id, **keeps client_id for legacy compatibility**)

**Kolom tenant_id ada di 9 tabel:**
- `users`, `roles`, `media_assets`, `layouts`, `playlists`, `screens`, `audit_logs`, `screen_pairing_codes`, `queue_slots`

**DEFERRED TABLES (not created in MVP, mentioned in design as "future"):**
- `layout_versions` (full versioning history)
- `screen_heartbeat_history` (retention beyond last_seen)
- `advertisements`, `ad_campaigns`, `ad_schedules` (advertising module)
- `layout_templates` (beyond seed data templates)
- `tenant_settings` (tenant-specific overrides)
- `screen_groups` (grouping/tagging)
- `notifications`, `alert_rules` (alerting system)
- `media_thumbnails` (generated thumbnails)

---

## 1️⃣ WEEK 1: Foundation (Auth, RBAC, Users, Audit)

### 1.1 Database Migration to MySQL

**REQ-DB-001:** Migration Setup  
WHEN developer runs `npx prisma migrate dev`,  
THE SYSTEM SHALL create all required tables in MySQL 8.0+ database,  
WITH successful migration log and no errors.

**REQ-DB-002:** Seed Data  
WHEN migration completes,  
THE SYSTEM SHALL automatically seed:
- Default tenant (id: "DEFAULT", name: "Default Organization")
- 4 roles: Super Admin, Supervisor, Editor, Monitor
- Explicit permissions (see REQ-RBAC-006 for complete list)
- Default Super Admin user (email from env `SEED_ADMIN_EMAIL`, password hashed from env `SEED_ADMIN_PASSWORD`)
- Role-permission assignments matching role definitions in spec
- Flag Super Admin user as `must_change_password = true`
WITH no duplicate data, AND validation that required env vars are set before seeding.

**REQ-DB-003:** Soft Delete & Timestamps  
WHEN User, MediaAsset, or Layout entity is deleted,  
THE SYSTEM SHALL set `deleted_at` timestamp instead of physical deletion,  
AND exclude soft-deleted records from default queries,  
WITH option to include via explicit parameter (Super Admin only).

**Note:** Other entities use hard delete for MVP.

**REQ-DB-004:** Audit Trail Fields  
WHEN any audited entity is created or updated,  
THE SYSTEM SHALL automatically populate `created_by`, `updated_by`, `created_at`, `updated_at`,  
WITH user ID from JWT token context.

---

### 1.2 Authentication System

**REQ-AUTH-001:** User Registration  
WHEN Super Admin creates a new user via API,  
THE SYSTEM SHALL:
- Validate email format and uniqueness
- Hash password using bcrypt (10 rounds)
- Assign specified role(s)
- Assign to current tenant
- Return user object (without password)
WITH 201 status or appropriate error (409 if duplicate, 400 if validation fails).

**REQ-AUTH-002:** Login with JWT  
WHEN user submits valid credentials to `/api/v1/auth/login`,  
THE SYSTEM SHALL:
- Verify email exists and not soft-deleted
- Verify password hash matches
- If `must_change_password = true`:
  - Return 403 with message "Password change required"
  - Generate temporary token (JWT, expires 10 minutes, special claim `change_password: true`)
  - User must use this token ONLY for `/api/v1/users/me/password` endpoint
- If password change not required:
  - Generate access token (JWT, expires 15 minutes)
  - Generate refresh token (crypto.randomBytes(32).toString('hex'), 64 characters)
  - Store SHA-256 hash of refresh token in database with expiry (7 days)
  - Return both tokens (plaintext), user info, and permissions
WITH 200 status (normal login) or 403 (password change required), or 401 if credentials invalid.

**REQ-AUTH-003:** Token Refresh  
WHEN user submits valid refresh token to `/api/v1/auth/refresh`,  
THE SYSTEM SHALL:
- Hash submitted token with SHA-256
- Lookup by hash in `refresh_tokens` table
- Validate token exists and not expired
- Generate new access token
- Optionally rotate refresh token (generate new, hash SHA-256, store, revoke old)
- Return new access and refresh tokens
WITH 200 status, or 401 if token invalid/expired.

**REQ-AUTH-004:** Logout  
WHEN user submits logout request with refresh token,  
THE SYSTEM SHALL:
- Hash token with SHA-256
- Delete matching record from `refresh_tokens` table (token revocation)
- Invalidate session
- Return success message
WITH 200 status.

**REQ-AUTH-005:** Password Reset (Simplified)  
WHEN Super Admin resets user password via API,  
THE SYSTEM SHALL:
- Generate temporary password (or accept new password)
- Hash with bcrypt and update user password
- Optionally force password change on next login
- Revoke all existing refresh tokens for that user
WITH 200 status.

**REQ-AUTH-006:** Rate Limiting  
WHEN any IP exceeds 100 requests per minute to any authenticated endpoint,  
THE SYSTEM SHALL return 429 Too Many Requests,  
WITH Retry-After header.

**~~REQ-AUTH-007:~~ Account Lockout** *(DEFERRED to Post-MVP)*

---

### 1.3 RBAC (Dynamic Roles & Permissions)

**REQ-RBAC-001:** Permission Check on Endpoints  
WHEN authenticated request hits protected endpoint,  
THE SYSTEM SHALL:
- Extract user ID from JWT
- Load user's roles and permissions from database
- Check if user has required permission (e.g., "media:upload")
- Allow request if permission granted, deny with 403 if not
WITH clear error message indicating missing permission.

**REQ-RBAC-002:** Role CRUD by Super Admin  
WHEN Super Admin creates/updates/deletes role via `/api/v1/roles`,  
THE SYSTEM SHALL:
- Validate role name uniqueness per tenant
- Allow assigning multiple permissions to role
- Prevent deletion of system roles (Super Admin role) if users assigned
- Audit the change
WITH 200/201 status or appropriate error.

**~~REQ-RBAC-003:~~ Permission CRUD API** *(DEFERRED to Post-MVP)*  
Permissions are seeded only. No API to create/update permissions in MVP.

**REQ-RBAC-004:** Assign/Revoke Role to User  
WHEN Super Admin assigns role to user,  
THE SYSTEM SHALL:
- Validate user and role exist in same tenant
- Create user-role association
- Invalidate user's cached permissions (if caching implemented)
- Audit the assignment
WITH 200 status.

**REQ-RBAC-005:** Dynamic Permission Loading  
WHEN system starts or permission cache expires,  
THE SYSTEM SHALL load all permissions from database,  
WITH no hardcoded permissions in code.

**REQ-RBAC-006:** Default Roles Definition  
WHEN system seeds database,  
THE SYSTEM SHALL create these roles with **explicit permissions** (no wildcards):

**Complete Permission List (seed all 23 permissions):**
- `user:read`, `user:create`, `user:update`, `user:delete`
- `role:read`, `role:create`, `role:update`, `role:delete`
- `media:read`, `media:upload`, `media:update`, `media:delete`
- `layout:read`, `layout:create`, `layout:update`, `layout:delete`, `layout:publish`
- `playlist:read`, `playlist:create`, `playlist:update`, `playlist:delete`
- `screen:read`, `screen:create`, `screen:update`, `screen:delete`, `screen:control`
- `dashboard:read`
- `audit:read`
- `queue:call` (legacy compatibility)
- `settings:read`, `settings:update`

**Super Admin Role:**
- ALL 23 permissions listed above

**Supervisor Role:**
- `user:read`
- `layout:read`, `layout:create`, `layout:update`, `layout:delete`, `layout:publish`
- `media:read`, `media:upload`, `media:update`, `media:delete`
- `playlist:read`, `playlist:create`, `playlist:update`, `playlist:delete`
- `screen:read`, `screen:create`, `screen:update`, `screen:delete`, `screen:control`
- `dashboard:read`
- `audit:read`
- `queue:call`

**Editor Role:**
- `layout:read`, `layout:create`, `layout:update`, `layout:publish`
- `media:read`, `media:upload`, `media:update`, `media:delete`
- `playlist:read`, `playlist:create`, `playlist:update`, `playlist:delete`
- `queue:call`

**Monitor Role:**
- `dashboard:read`
- `screen:read`
- `layout:read`

WITH clear documentation of each permission.

---

### 1.4 User Management

**REQ-USER-001:** List Users (Paginated)  
WHEN user with `user:read` permission requests `/api/v1/users?page=1&limit=10`,  
THE SYSTEM SHALL:
- Return users filtered by current tenant
- Exclude soft-deleted users (unless `include_deleted=true` by Super Admin)
- Exclude password field from response
- Support search by email/name
- Support filter by role, status (active/inactive)
WITH pagination metadata (total, page, limit, pages).

**REQ-USER-002:** Get User by ID  
WHEN user with `user:read` requests `/api/v1/users/:id`,  
THE SYSTEM SHALL return user details including roles and permissions (expanded),  
WITH 200 status or 404 if not found/not in tenant.

**REQ-USER-003:** Update User  
WHEN user with `user:update` updates user via `/api/v1/users/:id`,  
THE SYSTEM SHALL:
- Allow updating: name, email (if unique), status (active/inactive), roles
- NOT allow updating: password (separate endpoint), tenant_id (via Super Admin only)
- Validate email format and uniqueness
- Audit the change
WITH 200 status or appropriate error.

**REQ-USER-004:** Deactivate User (Soft Delete)  
WHEN user with `user:delete` deactivates user,  
THE SYSTEM SHALL:
- Set `deleted_at` timestamp
- Revoke all refresh tokens
- Log event in audit log
- Prevent user login
WITH 200 status.

**~~REQ-USER-005:~~ Reactivate User** *(DEFERRED to Post-MVP)*

**REQ-USER-006:** Self-Profile Management  
WHEN authenticated user requests `/api/v1/users/me`,  
THE SYSTEM SHALL return own profile including roles and permissions,  
WITH 200 status.

**REQ-USER-007:** Change Own Password  
WHEN authenticated user submits current and new password to `/api/v1/users/me/password`,  
THE SYSTEM SHALL:
- Accept both normal access token AND temporary token (from REQ-AUTH-002 when `must_change_password = true`)
- If temporary token: validate special claim `change_password: true` and allow this endpoint only
- Verify current password (if normal token) or skip verification (if temporary token for forced change)
- Validate new password strength (min 8 chars, 1 uppercase, 1 lowercase, 1 number)
- Hash new password with bcrypt
- Set `must_change_password = false`
- Revoke all existing refresh tokens except current
WITH 200 status or 400/401 if validation fails.

---

### 1.5 Audit Log

**REQ-AUDIT-001:** Log Critical Actions  
WHEN user performs sensitive action (create/update/delete user, role, layout, screen),  
THE SYSTEM SHALL create audit log entry with:
- Timestamp
- User ID and tenant ID
- Action type (enum: CREATE, UPDATE, DELETE, LOGIN, LOGOUT, etc.)
- Resource type (e.g., "User", "Layout")
- Resource ID
- Changes (JSON diff of old vs new values, if applicable)
- IP address and user agent
WITH no performance degradation (async logging preferred).

**REQ-AUDIT-002:** View Audit Logs  
WHEN user with `audit:read` requests `/api/v1/audit-logs`,  
THE SYSTEM SHALL:
- Return logs filtered by tenant
- Support pagination
- Support filters: date range, user, action type, resource type
- Order by timestamp DESC by default
WITH 200 status.

**~~REQ-AUDIT-003:~~ Audit Log Retention** *(DEFERRED to Post-MVP)*  
Manual cleanup only for MVP.

---

### 1.6 Settings Management

**REQ-SETTINGS-001:** Global Settings  
WHEN system starts,  
THE SYSTEM SHALL load settings from `settings` table (key-value, scoped: global/tenant),  
WITH defaults if not set:
- `app.name` = "S7S Digital Signage"
- `upload.max_size_mb` = 100
- `player.heartbeat_interval_sec` = 30
- `player.offline_threshold_sec` = 90
- `session.access_token_ttl_min` = 15
- `session.refresh_token_ttl_days` = 7
WITH validation for expected types (int, string, bool).

**REQ-SETTINGS-002:** Update Settings  
WHEN Super Admin updates setting via `/api/v1/settings/:key`,  
THE SYSTEM SHALL:
- Validate value type matches expected
- Update in database
- Optionally invalidate cache
- Audit the change
WITH 200 status or 400 if invalid.

**~~REQ-SETTINGS-003:~~ Tenant-Specific Settings Override** *(DEFERRED to Post-MVP)*  
Global settings only for MVP. All settings apply to default tenant.

---

## 2️⃣ WEEK 2: Media Library & Layout Engine

### 2.1 Media Library

**REQ-MEDIA-001:** Upload Media  
WHEN user with `media:upload` uploads file to `/api/v1/media/upload`,  
THE SYSTEM SHALL:
- Validate file type (image: jpg, jpeg, png, gif, webp; video: mp4, webm)
- Validate file size <= `upload.max_size_mb` from settings
- Generate unique filename (UUID + extension)
- Store file in configured storage (local or S3-compatible via abstraction)
- Create `media_assets` record with metadata (filename, url, type, size, mime, duration if video)
- Associate with current tenant
- Return media object with URL
WITH 201 status or 400/413 if validation fails.

**REQ-MEDIA-002:** Storage Abstraction  
WHEN file is uploaded,  
THE SYSTEM SHALL use StorageService interface with implementations:
- LocalStorageService (default, stores in `./uploads/`)
- S3StorageService (optional, for S3-compatible, configured via env)
WITH seamless switching via environment variable (STORAGE_TYPE=local|s3).

**REQ-MEDIA-003:** List Media (Paginated)  
WHEN user with `media:read` requests `/api/v1/media`,  
THE SYSTEM SHALL:
- Return media assets filtered by tenant
- Exclude soft-deleted
- Support filters: type (image/video), search by filename
- Support sorting by created_at, size
- Include thumbnail URL for images (defer generation to post-MVP, return original for now)
WITH pagination.

**REQ-MEDIA-004:** Get Media by ID  
WHEN user requests `/api/v1/media/:id`,  
THE SYSTEM SHALL return media details with usage count (how many layouts/playlists use it),  
WITH 200 or 404.

**REQ-MEDIA-005:** Delete Media  
WHEN user with `media:delete` deletes media,  
THE SYSTEM SHALL:
- Check if media is used in any layout zone or playlist
- If used, return 409 Conflict with list of dependent resources
- If not used, soft-delete media record and optionally delete physical file (configurable)
- Audit the deletion
WITH 200/409 status.

**REQ-MEDIA-006:** Media URL Access  
WHEN player or CMS requests media file via URL (e.g., `/api/v1/media/:id/file` or `/uploads/:filename`),  
THE SYSTEM SHALL:
- Serve file with correct Content-Type header
- Support range requests (for video streaming)
- Optionally check auth token (defer strict enforcement to post-MVP)
WITH 200 or 404.

---

### 2.2 Media Type Registry

**REQ-MEDIATYPE-001:** Media Type Definition  
WHEN system initializes,  
THE SYSTEM SHALL load media type definitions from `media_types` table,  
WITH at least these types seeded:
- `image` (config schema: {duration: number, fit: "cover"|"contain"|"fill"})
- `video` (config schema: {loop: boolean, muted: boolean})
- `running_text` (config schema: {text: string, speed: number, direction: "left"|"right"|"up"|"down", fontSize: number, color: string})
- `datetime` (config schema: {format: string, timezone: string, fontSize: number, color: string})
- `queue_widget` (config schema: {queueSlotId?: number, displayMode: "single"|"list"})
WITH JSON Schema validation for config.

**REQ-MEDIATYPE-002:** Extensibility via Registry  
WHEN new media type is added to `media_types` table (post-MVP),  
THE SYSTEM SHALL:
- Load type definition including config JSON Schema from database
- Validate zone config against schema
- Player component for new type must be registered in player codebase once (via TypeScript registry map)
WITH minimal code changes (add component to registry, no changes to core layout rendering logic).

**Clarification:** Schema and validation rules come from database. Component code must be added to player for rendering (not "zero code changes" but isolated to registry).

---

### 2.3 Layout Engine & Editor

**REQ-LAYOUT-001:** Create Layout  
WHEN user with `layout:create` creates layout via `/api/v1/layouts`,  
THE SYSTEM SHALL:
- Validate name uniqueness per tenant
- Accept resolution (default: 1920x1080)
- Accept orientation: landscape|portrait
- Create layout with status: draft
- Associate with tenant
- Audit creation
WITH 201 status.

**~~REQ-LAYOUT-002:~~ Layout Versioning** *(SIMPLIFIED for MVP)*  
Layouts have only `draft` and `published` status. When published, snapshot zones to `layout_snapshot` JSON column. Full version history deferred to post-MVP.

**REQ-LAYOUT-003:** Add/Update/Delete Zone  
WHEN user edits layout zones via `/api/v1/layouts/:id/zones`,  
THE SYSTEM SHALL:
- Accept zone properties: name, x, y, width, height (percentages or pixels), z-index
- Accept zone config: background color, border, border radius, opacity, padding
- Accept **either**:
  - `widgetType` (enum: running_text, datetime, queue_widget) + `widgetConfig` (JSON validated against widget schema)
  - **OR** `playlistId` (references playlist of images/videos)
- Reject zones with both widgetType and playlistId (validation error: "Zone cannot have both widget and playlist")
- Validate zone coordinates within layout resolution
- Validate widgetConfig against schema from `media_types` table
- Update `layout_zones` table
WITH 200 status or 400 if validation fails.

**Clarification:** Zone shows ONE thing: a widget (text, clock, queue) OR a playlist (rotating images/videos). Not both.

**REQ-LAYOUT-004:** Drag & Drop Editor (Frontend)  
WHEN user opens layout editor at `/cms/layouts/:id/edit`,  
THE SYSTEM SHALL:
- Render canvas with layout resolution (scaled to fit screen)
- Load zones from API
- Allow dragging zones (react-rnd or similar library)
- Allow resizing zones
- Allow z-index adjustment (bring to front/back)
- Show properties panel for selected zone (media type picker, config editor)
- Autosave changes on edit (debounced API calls) or manual save button
- Show live preview of zones with mock content
WITH responsive UI and undo/redo (optional for MVP).

**REQ-LAYOUT-005:** Layout Templates  
WHEN system seeds,  
THE SYSTEM SHALL create template layouts:
- "Fullscreen Single" (1 zone covering 100%)
- "Split 2 Columns" (2 zones 50/50)
- "L-Shape Queue + Video" (5 queue boxes left, video center-right, ticker bottom)
- "Grid 2x2" (4 equal zones)
WITH user ability to duplicate template to create new layout.

**REQ-LAYOUT-006:** Publish Layout  
WHEN user with `layout:publish` publishes layout,  
THE SYSTEM SHALL:
- Change status from draft to published
- Snapshot current zones to `layout_snapshot` JSON column
- Emit WebSocket event `layout:changed` to all screens using this layout
- Audit the publish
WITH 200 status.

**REQ-LAYOUT-007:** Assign Layout to Screen  
WHEN user assigns layout to screen via `/api/v1/screens/:id/layout`,  
THE SYSTEM SHALL:
- Validate layout is published
- Update screen's `active_layout_id`
- Emit WebSocket event to screen: `layout:changed` with new layout data
WITH 200 status.

**~~REQ-LAYOUT-008:~~ Rollback to Previous Version** *(DEFERRED to Post-MVP)*  
No versioning/rollback in MVP. Users manually recreate layout if needed.

---

### 2.4 Playlist (Simplified for MVP)

**REQ-PLAYLIST-001:** Create Playlist  
WHEN user with `playlist:create` creates playlist,  
THE SYSTEM SHALL:
- Accept name and tenant association
- Create empty playlist
WITH 201 status.

**REQ-PLAYLIST-002:** Add Items to Playlist  
WHEN user adds media to playlist via `/api/v1/playlists/:id/items`,  
THE SYSTEM SHALL:
- Accept array of {mediaAssetId, duration (seconds), order}
- Validate media assets exist and belong to tenant
- Insert `playlist_items` records
WITH 200 status.

**REQ-PLAYLIST-003:** Assign Playlist to Zone  
WHEN layout zone is configured with playlistId,  
THE SYSTEM SHALL:
- Load playlist items in order
- Player rotates through items with specified duration
WITH seamless transitions (defer advanced transitions to post-MVP).

---

## 3️⃣ WEEK 3: Player (Pairing, Render, Auto-Run, Fullscreen)

### 3.1 Screen Pairing

**REQ-SCREEN-001:** Generate Pairing Code  
WHEN user with `screen:create` generates pairing code via `/api/v1/screens/pairing-code`,  
THE SYSTEM SHALL:
- Generate 6-digit alphanumeric code (or QR code data)
- Store code with expiry (10 minutes) in `screen_pairing_codes` table
- Associate with tenant
- Return code and optional QR image
WITH 201 status.

**REQ-SCREEN-002:** Pair Screen  
WHEN player opens at `/player` and enters pairing code,  
THE SYSTEM SHALL:
- Validate code exists and not expired
- Create `screens` record with:
  - Unique screen_token (crypto.randomBytes(32).toString('hex'), 64 characters)
  - SHA-256 hash of screen_token stored in `token_hash` column
  - Name (auto-generated: "Screen-{random}" or user-provided)
  - Tenant ID from code
  - Status: online
  - Last seen: now
- Delete pairing code
- Return plaintext screen_token and screen_id to player
- Player stores token in localStorage
WITH 200 or 400/404 if code invalid.

**Token Security:** screen_token hashed with SHA-256 before storage. Can be revoked by deleting screen record or nullifying token_hash.

**REQ-SCREEN-003:** Screen Re-Identification  
WHEN player reloads or restarts,  
THE SYSTEM SHALL:
- Load screen_token from localStorage
- Send token to `/api/v1/player/identify`
- Backend hashes token with SHA-256, looks up in `screens.token_hash` column
- Extracts tenant_id from screen record (not from token)
- Returns screen config (id, name, layout, tenant) filtered by tenant
WITH 200 or 401 if token invalid (triggers re-pairing).

**Security:** Tenant determined by screen record, not client input. Screen token does not encode tenant (unlike JWT).

---

### 3.2 Player Rendering

**REQ-PLAYER-001:** Load Layout  
WHEN player identifies successfully,  
THE SYSTEM SHALL:
- Fetch assigned layout via `/api/v1/player/layout`
- Load all zones with media types and configurations
- Render zones at specified positions (transform CSS based on actual screen resolution)
WITH JSON response containing full layout structure.

**REQ-PLAYER-002:** Render Widgets and Playlists  
WHEN player renders zone,  
THE SYSTEM SHALL:
- If zone has `widgetType`, instantiate widget component:
  - **running_text:** animated text with speed, direction, font, color
  - **datetime:** live clock with format and timezone
  - **queue_widget:** subscribe to WebSocket `queue:call` events, display queue number and loket name
- If zone has `playlistId`, load playlist items and rotate:
  - **Image:** `<img>` with src, fit mode, duration auto-advance to next item
  - **Video:** `<video>` with autoplay, loop (or advance to next item if not looping)
- Apply zone styling (background, border, opacity)
WITH smooth rendering and no flicker.

**Clarification:** Zone displays widget OR playlist, not both (enforced by backend validation).

**REQ-PLAYER-003:** Playlist Rotation  
WHEN zone has playlist assigned,  
THE SYSTEM SHALL:
- Load playlist items in order
- Display each item for specified duration
- Transition to next item (simple fade or cut)
- Loop back to first item after last
WITH accurate timing (±100ms tolerance).

**REQ-PLAYER-004:** WebSocket Real-time Updates  
WHEN backend emits WebSocket event,  
THE SYSTEM SHALL:
- **`layout:changed`**: reload layout and re-render all zones
- **`queue:call` (legacy)**: update queue widget if present, trigger TTS if configured
- **`emergency:message`**: show overlay with message (defer to post-MVP)
- **`player:reload`**: hard reload page
WITH connection auto-reconnect on disconnect (exponential backoff, max 30 seconds).

---

### 3.3 Player Auto-Run & Fullscreen

**REQ-PLAYER-005:** Auto-Run on Load  
WHEN player page loads at `/player`,  
THE SYSTEM SHALL:
- Check if screen_token exists in localStorage
- If exists: auto-identify and start rendering
- If not exists: show pairing code input form (requires user to enter code and click "Pair")
- After pairing or identification, start rendering immediately
WITH loading indicator during identification.

**Clarification:** Pairing requires one user interaction (entering code). After that, player runs automatically on reload.

**REQ-PLAYER-006:** Auto-Fullscreen (with User Gesture)  
WHEN player successfully loads layout,  
THE SYSTEM SHALL:
- Provide "Start Fullscreen" button after pairing (user clicks once)
- Call Fullscreen API on button click
- If browser blocks, show persistent "Press F11 for fullscreen" message
- If launched with Chrome kiosk flag (`--kiosk`), fullscreen is automatic
WITH clear instructions in player UI and deployment docs.

**Clarification:** Modern browsers require user gesture for fullscreen. One click during setup is acceptable. Kiosk mode bypasses this.

**REQ-PLAYER-007:** Kiosk Mode Documentation  
WHEN user deploys player on dedicated hardware,  
THE SYSTEM SHALL provide documentation on:
- Chrome kiosk mode flag: `--kiosk --app=https://player-url.com/player`
- Auto-start on boot (Windows Task Scheduler, Linux systemd, Android kiosk apps)
- Hide cursor after idle (CSS or JS)
- Disable right-click and keyboard shortcuts (JS event prevention)
WITH step-by-step guide in README or docs.

**~~REQ-PLAYER-008:~~ Prevent Screen Sleep** *(SIMPLIFIED for MVP)*  
Use Wake Lock API if supported. No fallback for MVP. Document OS-level screen sleep settings in deployment guide.

---

### 3.4 Player Heartbeat & Monitoring

**REQ-HEARTBEAT-001:** Send Heartbeat  
WHEN player is running,  
THE SYSTEM SHALL send heartbeat to `/api/v1/player/heartbeat` every `player.heartbeat_interval_sec`,  
WITH payload: {screen_token, timestamp, player_version, browser_info, resolution},  
AND backend updates `screens.last_seen` and `screens.status = "online"`.

**REQ-HEARTBEAT-002:** Detect Offline Screen  
WHEN backend cron job runs (every 60 seconds),  
THE SYSTEM SHALL:
- Check all screens where `last_seen < NOW() - player.offline_threshold_sec`
- Update `screens.status = "offline"`
- Optionally log alert (defer notification to post-MVP)
WITH no performance impact (indexed query).

**REQ-HEARTBEAT-003:** Screen Status in Dashboard  
WHEN user with `dashboard:read` views `/cms/dashboard`,  
THE SYSTEM SHALL:
- Show list/grid of screens with status badge (🟢 Online / 🔴 Offline)
- Show last_seen timestamp (relative time, e.g., "2 minutes ago")
- Show assigned layout name
- Support filter by status and search by name
WITH real-time updates via WebSocket (optional, polling acceptable for MVP).

---

### 3.5 Queue Widget Integration (Critical Compatibility)

**REQ-QUEUE-001:** Queue Widget Component  
WHEN layout zone has widgetType = "queue_widget",  
THE SYSTEM SHALL:
- Render queue display UI (slot number, loket name, current number)
- Subscribe to WebSocket event `queue:call` (existing event from legacy system)
- Update display when event received
- Trigger TTS if enabled in config (use existing TTS util from legacy player)
WITH smooth animation (highlight/pulse) on update.

**REQ-QUEUE-002:** Legacy Queue Endpoint Compatibility  
WHEN operator calls queue via `/api/signage/:clientId/queue/call` (legacy endpoint),  
THE SYSTEM SHALL:
- Accept request with **optional** `X-API-Key` header (tenant-specific API key)
- If API key provided:
  - Hash with SHA-256 and validate against `tenants.api_key_hash` column
  - If hash does not match, return 401 Unauthorized
- If no API key provided, allow request (backwards compatibility with existing operator panel)
- Map `clientId` to `tenant_id` (1:1 mapping: clientId = tenant.id for default tenant)
- Update `queue_slots` table (keep existing table structure with client_id column)
- Emit legacy WebSocket event `queue:{clientId}` AND new event `queue:call` to all screens in tenant
WITH no breaking changes to existing operator panel.

**Security Note:** API key optional for MVP to maintain compatibility. Can be enforced post-MVP.

**REQ-QUEUE-003:** Test Legacy Queue Flow  
WHEN operator uses existing operator panel at `/operator`,  
THE SYSTEM SHALL:
- Call legacy queue endpoint
- Event received by new player and queue widget updates
- TTS triggered in new player
WITH manual verification for player behavior and automated E2E test for API/WebSocket (covered by REQ-TEST-003).

---

## 4️⃣ WEEK 4: Dashboard, Testing, Deploy, Docs

### 4.1 Dashboard

**REQ-DASHBOARD-001:** Overview Stats  
WHEN user with `dashboard:read` views `/cms/dashboard`,  
THE SYSTEM SHALL display:
- Total screens (count)
- Online screens (count + %)
- Offline screens (count + %)
- Total layouts (count)
- Total media assets (count)
- Tenant name
WITH real-time or near-real-time data (<10s latency).

**REQ-DASHBOARD-002:** Screen List/Grid  
WHEN user views dashboard,  
THE SYSTEM SHALL:
- Show screens in table or grid view (toggle)
- Columns: Name, Status (badge), Last Seen (relative time), Layout, Resolution, Actions
- Actions: View, Edit, Reload (send WebSocket), Delete
- Pagination and search
WITH responsive layout (mobile-friendly).

**REQ-DASHBOARD-003:** Screen Detail View (Simplified)  
WHEN user clicks screen detail,  
THE SYSTEM SHALL show:
- Pairing date, screen_token (masked, e.g., "abc...xyz"), last_seen, status
- Assigned layout name (link to layout detail)
- Layout change dropdown, rename, reload button
- **NO heartbeat history** (just last_seen timestamp)
WITH 200 status.

**REQ-DASHBOARD-004:** Remote Actions  
WHEN user with `screen:control` sends action to screen (e.g., reload),  
THE SYSTEM SHALL:
- Emit WebSocket event to specific screen: `player:reload` or `player:update_config`
- Screen listens and executes action
- Log action in audit log
WITH confirmation in UI ("Command sent").

---

### 4.2 Testing

**REQ-TEST-001:** Unit Tests for Auth  
WHEN developer runs `npm run test`,  
THE SYSTEM SHALL:
- Execute unit tests for AuthService, RBACGuard, UserService
- Cover: login success/fail, token generation/validation, permission check
WITH passing tests (no coverage target for MVP).

**REQ-TEST-002:** Integration Tests for RBAC  
WHEN developer runs integration tests,  
THE SYSTEM SHALL:
- Test: user with permission can access endpoint, user without permission gets 403
- Test: role assignment grants permissions dynamically
WITH automated assertions.

**REQ-TEST-003:** E2E Test: Queue Calling  
WHEN E2E test runs,  
THE SYSTEM SHALL:
- Call legacy queue endpoint `/api/signage/:clientId/queue/call` with optional X-API-Key header
- Assert HTTP 200 response
- Assert WebSocket event emitted (via mock WebSocket client)
- Assert queue_slots table updated (query database)
WITH test passing consistently.

**Scope:** API and WebSocket only. No headless browser/UI testing for MVP.

**REQ-TEST-004:** E2E Test: Layout Publish to Player  
WHEN E2E test runs,  
THE SYSTEM SHALL:
- Authenticate as Editor user
- Create layout via API
- Add zone with widget via API
- Publish layout via API
- Assign to test screen via API
- Assert WebSocket event `layout:changed` sent (via mock WebSocket client listening)
WITH test passing.

**Scope:** API and WebSocket only. No headless browser/UI testing for MVP.

---

### 4.3 Deployment

**REQ-DEPLOY-001:** Environment Configuration  
WHEN deploying to staging/production,  
THE SYSTEM SHALL:
- Load config from environment variables (validated via @nestjs/config):
  - DATABASE_URL (MySQL connection string)
  - JWT_SECRET
  - JWT_REFRESH_SECRET
  - SEED_ADMIN_EMAIL
  - SEED_ADMIN_PASSWORD
  - STORAGE_TYPE (local|s3)
  - S3_BUCKET, S3_REGION, S3_ACCESS_KEY, S3_SECRET_KEY (if S3)
  - CORS_ORIGINS (comma-separated)
  - RATE_LIMIT_MAX, RATE_LIMIT_WINDOW
- Provide `.env.example` with all variables
WITH validation on startup (fail fast if required vars missing).

**REQ-DEPLOY-002:** Database Migration on Deploy  
WHEN deploying backend,  
THE SYSTEM SHALL:
- Run `npx prisma migrate deploy` (applies pending migrations)
- Run seed script if `RUN_SEED=true` env var set
WITH rollback plan documented (e.g., restore DB backup).

**REQ-DEPLOY-003:** Frontend Deployment  
WHEN deploying frontend to Vercel,  
THE SYSTEM SHALL:
- Build Next.js app with `NEXT_PUBLIC_API_URL` env var pointing to backend
- Use API routes in Next.js for proxying (optional) or direct calls to backend
- Enable CORS on backend for Vercel domain
WITH successful build and deployment.

**REQ-DEPLOY-004:** Backend Deployment  
WHEN deploying backend to Railway/Render/VPS,  
THE SYSTEM SHALL:
- Support WebSocket connections (not serverless)
- Connect to managed MySQL 8.0+ (Railway MySQL, AWS RDS, DigitalOcean Managed Database)
- Expose health check endpoint `/health` for monitoring
WITH uptime >99% (dependent on hosting provider).

**Database:** MySQL 8.0+ only. No PostgreSQL fallback.

---

### 4.4 Documentation

**REQ-DOC-001:** Installation Guide  
WHEN developer reads README,  
THE SYSTEM SHALL provide:
- Prerequisites (Node 18+, MySQL 8+)
- Clone, install, migrate, seed, run instructions
- Environment variable setup
WITH clear step-by-step commands.

**REQ-DOC-002:** API Documentation  
WHEN developer/integrator accesses `/api/docs`,  
THE SYSTEM SHALL:
- Display Swagger UI with all endpoints
- Show schemas, request/response examples
- Include authentication instructions
WITH comprehensive coverage of all public endpoints.

**REQ-DOC-003:** Player Setup Guide  
WHEN administrator deploys player on TV/monitor,  
THE SYSTEM SHALL provide guide on:
- Opening player URL
- Entering pairing code
- Enabling fullscreen (via button or kiosk mode)
- Kiosk mode setup (Windows, Linux, Android)
- Troubleshooting (network, WebSocket, TTS)
WITH screenshots and common pitfalls.

**REQ-DOC-004:** User Guide (CMS)  
WHEN user (Editor role) uses CMS,  
THE SYSTEM SHALL provide guide (can be separate doc or in-app help) covering:
- Uploading media
- Creating layout
- Editing zones
- Publishing layout
- Assigning layout to screen
WITH workflow diagrams (optional).

---

## 5️⃣ Cross-Cutting Requirements

### 5.1 Multi-Tenant Foundation

**REQ-TENANT-001:** Tenant Isolation  
WHEN any query executes,  
THE SYSTEM SHALL automatically filter by `tenant_id` from user's JWT context,  
WITH no cross-tenant data leakage (enforced by global filter or decorator).

**REQ-TENANT-002:** Default Tenant Setup  
WHEN system is seeded,  
THE SYSTEM SHALL create tenant with id="DEFAULT" and name="Default Organization",  
AND assign Super Admin user to this tenant,  
WITH ability to create additional tenants manually (UI deferred to post-MVP).

**~~REQ-TENANT-003:~~ Tenant CRUD API** *(DEFERRED to Post-MVP)*  
Tenant management UI deferred. Manual database insert for additional tenants in MVP.

---

### 5.2 i18n (Internationalization) Structure

**~~REQ-I18N-001:~~ Backend Message i18n** *(SIMPLIFIED for MVP)*  
Backend returns error codes (e.g., `INVALID_CREDENTIALS`) and English messages. Frontend can translate if needed. Full backend i18n deferred.

**REQ-I18N-002:** Frontend i18n Setup  
WHEN frontend renders,  
THE SYSTEM SHALL:
- Use next-intl or similar library
- Load translations from `locales/id.json`
- Provide structure for adding `en.json` later
- Use translation keys in all UI text (no hardcoded strings)
WITH Bahasa Indonesia as default and only language for MVP.

**~~REQ-I18N-003:~~ Date/Time Localization** *(DEFERRED to Post-MVP)*  
Date formatting uses browser locale. Explicit timezone support deferred.

---

### 5.3 Error Handling

**REQ-ERROR-001:** Global Exception Filter  
WHEN any exception occurs in backend,  
THE SYSTEM SHALL:
- Catch exception via global filter
- Log with stack trace (to console or file, structured format)
- Return standardized error response:
  ```json
  {
    "statusCode": 400,
    "message": "Validation failed",
    "errors": [
      {"field": "email", "message": "Invalid email format"}
    ],
    "timestamp": "2024-11-19T10:00:00.000Z",
    "path": "/api/v1/users"
  }
  ```
WITH appropriate HTTP status code.

**~~REQ-ERROR-002:~~ Frontend Error Handling** *(DEFERRED to Post-MVP)*  
Basic error display sufficient for MVP. Advanced retry logic deferred.

---

### 5.4 Performance (Implicit, No Explicit Requirements)

Performance targets mentioned in assumptions. No specific requirements for MVP.

---

### 5.5 Security (Beyond Auth/RBAC)

**REQ-SEC-002:** XSS Prevention  
WHEN user-submitted text (layout name, running text content) is displayed,  
THE SYSTEM SHALL sanitize HTML (using library like DOMPurify in frontend),  
WITH no executable scripts rendered.

**REQ-SEC-003:** CORS Configuration  
WHEN frontend makes API request,  
THE SYSTEM SHALL:
- Accept requests only from whitelisted origins (env var CORS_ORIGINS)
- In production: Vercel domain + player domain
- In dev: localhost:3000, localhost:3002
WITH 403 for other origins.

**REQ-SEC-004:** Helmet & Security Headers  
WHEN backend starts,  
THE SYSTEM SHALL use Helmet middleware to set security headers:
- X-Frame-Options: DENY (or SAMEORIGIN)
- X-Content-Type-Options: nosniff
- Strict-Transport-Security (if HTTPS)
WITH CSP configured to allow media loading from storage domain.

---

## 6️⃣ Definition of Done (Acceptance Criteria)

### Week 1 Done When:
- [ ] MySQL database created and seeded with users (from env), roles, **explicit 23 permissions**, default tenant
- [ ] Super Admin must change password on first login
- [ ] User can login via `/api/v1/auth/login` and receive JWT tokens (refresh token hashed with SHA-256)
- [ ] Protected endpoints reject requests without token or permission
- [ ] Super Admin can create user, assign role, and new user inherits permissions
- [ ] Audit log captures user creation, login, role assignment
- [ ] Settings can be read and updated via API (global only, no tenant override)
- [ ] All Week 1 endpoints have Swagger docs
- [ ] Unit tests for AuthService and RBACGuard pass
- [ ] Integration test: login → access protected endpoint → success/403 based on role

### Week 2 Done When:
- [ ] User can upload image/video via CMS UI (simple form)
- [ ] Media list displays uploaded files with thumbnails (original image, no generation)
- [ ] Media soft-deleted (not hard delete)
- [ ] User can create layout via API
- [ ] Layout editor UI loads and allows dragging zones (basic, can be rough)
- [ ] Zones can be assigned **widget** (running_text, datetime, queue_widget) **OR** **playlist** (image/video rotation), **not both**
- [ ] Widget config validated against schema from `media_types` table
- [ ] Layout can be published (snapshot to `layout_snapshot` JSON column, no full versioning)
- [ ] Template layouts are seeded and can be duplicated
- [ ] All Week 2 endpoints have Swagger docs
- [ ] Integration test: upload media → create layout → add zone with widget → publish

### Week 3 Done When:
- [ ] Screen pairing generates code and player can pair successfully
- [ ] Screen token stored as SHA-256 hash in database, tenant extracted from screen record (not token)
- [ ] Paired player loads assigned layout and renders zones correctly
- [ ] Playlist zone displays images for specified duration, rotates to next
- [ ] Playlist zone autoplays video with loop or advances to next item
- [ ] Running text widget scrolls continuously
- [ ] Date/time widget updates every second
- [ ] Queue widget subscribes to WebSocket and updates on queue call (with TTS)
- [ ] Legacy queue endpoint `/api/signage/:clientId/queue/call` accepts **optional API key (SHA-256 hash validation)**, triggers update in new player
- [ ] Player sends heartbeat and dashboard shows online status (last_seen, no history)
- [ ] Player shows "Start Fullscreen" button after pairing (one user click), or auto-fullscreen with kiosk flag
- [ ] E2E test (API only): pair screen → assign layout → call queue → WebSocket event emitted → queue_slots updated

### Week 4 Done When:
- [ ] Dashboard displays screen list with online/offline status (last_seen, no heartbeat history)
- [ ] User can view screen details (simplified: no history) and change assigned layout
- [ ] User can send reload command to screen via WebSocket
- [ ] All endpoints have Swagger docs
- [ ] API has rate limiting enabled
- [ ] Frontend has basic i18n structure (Bahasa Indonesia loaded)
- [ ] README has installation and setup guide
- [ ] Player setup guide documented (kiosk mode, fullscreen button, troubleshooting)
- [ ] Automated tests pass (no coverage requirement, focus on critical paths)
- [ ] Application deployed to staging (Vercel + Railway + **MySQL 8.0+**)
- [ ] Demo walkthrough: login (force password change) → upload media → create layout with widget AND playlist zones → pair screen (enter code, click fullscreen) → publish → screen displays → call queue with API key → screen updates
- [ ] **CADANGAN: 3-4 hari** reserved at END of Week 4 for final bug fixes, deployment issues, and polish

---

## 7️⃣ Out-of-Scope Reminders (Post-MVP)

These will NOT be implemented in Month 1 but architecture will support future addition:

**Features Deferred:**
- Multi-tenant UI (tenant switcher, isolation UI)
- Advertising scheduler, campaigns, approval workflow, proof of play, billing
- Advanced media types: PDF, RSS, weather, browser/iframe, QR, audio
- Offline cache (Service Worker) in player
- Live screenshot from player
- Email/webhook alerts for screen offline
- Permission CRUD API (permissions seed-only for MVP)
- English translation (i18n keys prepared, translation deferred)
- White-label theming per tenant
- License/package limits enforcement
- Approval workflow for layouts/content
- Advanced analytics and reporting
- Redis caching (direct DB queries for MVP)
- Job queue (BullMQ) (synchronous operations for MVP)
- Mobile app for operator (browser sufficient for MVP)

**Requirements Moved to Out-of-Scope:**
- REQ-AUTH-007 (Account lockout after failed logins)
- REQ-RBAC-003 (Permission CRUD API)
- REQ-USER-005 (Reactivate soft-deleted user)
- REQ-AUDIT-003 (Audit log retention/archival)
- REQ-SETTINGS-003 (Tenant-specific settings override)
- REQ-TENANT-003 (Tenant CRUD API)
- REQ-LAYOUT-002 (Full version history with rollback)
- REQ-LAYOUT-008 (Rollback to previous version)
- REQ-DASHBOARD-003 (Heartbeat history in screen detail) - **kept as simplified version**
- REQ-PLAYER-008 (Wake Lock fallback with video)
- REQ-PERF-001/002 (Performance targets as requirements)
- REQ-PERF-003 (Load testing 50+ screens)
- REQ-SEC-001 (SQL injection as explicit requirement, Prisma handles implicitly)
- REQ-I18N-001 (Backend message i18n)
- REQ-I18N-003 (Explicit date/time localization)
- REQ-ERROR-002 (Advanced frontend error handling)
- REQ-TEST-001 coverage target (70%)
- E2E headless browser testing (API-only tests for MVP)

**Simplifications Applied:**
- Soft delete only for User, MediaAsset, Layout (not all entities)
- Layout versioning simplified to draft/published with single snapshot
- Screen detail without heartbeat history (last_seen only) - REQ-DASHBOARD-003 kept but simplified
- No reactivation of soft-deleted users (manual DB edit if needed)
- Global settings only (no tenant-specific overrides)
- Zone model: widget OR playlist, not both
- Fullscreen requires one user click (or kiosk flag), not fully automatic
- Refresh token and screen token: SHA-256 hash, not bcrypt

---

## 8️⃣ Assumptions & Constraints

### Assumptions:
- Developer has access to MySQL 8.0+ database (local or managed)
- Frontend can be deployed to Vercel (or similar)
- Backend can be deployed to service supporting WebSocket (Railway, Render, VPS)
- S3-compatible storage available (or local storage acceptable for MVP)
- Existing queue system operator panel will continue to work during migration (with optional API key)
- Solo developer working full-time can complete 1 phase per week with AI assistance
- **3-4 days reserved ONCE at END of Week 4** for final bug fixes, deployment polish, and unforeseen issues

### Constraints:
- Timeline: 1 month with 3-4 day buffer at END (non-negotiable)
- Team: Solo + AI (no parallelization, sequential phases)
- Budget: Minimal (free/cheap hosting tiers acceptable)
- Scope: MVP demo only, not feature-complete product
- Existing queue system must not break (compatibility layer with optional API key)
- MySQL 8.0+ required (no PostgreSQL, SQLite, or other DBMS)
- Super Admin credentials from environment variables (security requirement)
- Screen tokens and refresh tokens stored as SHA-256 hash (security requirement)
- Password stored as bcrypt hash (security requirement)
- Zone model: widget XOR playlist, not both (architectural constraint)
- Maximum 18 tables in database schema (scope constraint)

---

## 9️⃣ Success Metrics

### Technical Success:
- All automated tests pass
- Zero critical security vulnerabilities (run npm audit)
- API response time <500ms (95th percentile)
- Player renders layout within 2 seconds
- WebSocket connection stable for 24 hours continuous run
- Zero SQL injection or XSS vulnerabilities (manual review)

### Functional Success:
- User can complete full workflow: login → upload → create layout → pair screen → publish → see on screen
- Queue calling from operator panel updates player in <1 second
- 10 screens can connect simultaneously and receive updates

### Business Success (Demo):
- Stakeholder can demo system to potential customer end-to-end
- System visually appealing (basic UI polish, no broken layouts)
- Documentation clear enough for external developer to understand and extend

---

**Status:** ⏸️ PENDING APPROVAL  
**Next Step:** Stakeholder review and approval before proceeding to `design.md`  
**Estimated Review Time:** 1-2 hours

---

## 📊 Requirements Summary Table

| ID | Title | Week |
|----|-------|------|
| REQ-DB-001 | Migration Setup | 1 |
| REQ-DB-002 | Seed Data | 1 |
| REQ-DB-003 | Soft Delete & Timestamps | 1 |
| REQ-DB-004 | Audit Trail Fields | 1 |
| REQ-AUTH-001 | User Registration | 1 |
| REQ-AUTH-002 | Login with JWT | 1 |
| REQ-AUTH-003 | Token Refresh | 1 |
| REQ-AUTH-004 | Logout | 1 |
| REQ-AUTH-005 | Password Reset (Simplified) | 1 |
| REQ-AUTH-006 | Rate Limiting | 1 |
| REQ-RBAC-001 | Permission Check on Endpoints | 1 |
| REQ-RBAC-002 | Role CRUD by Super Admin | 1 |
| REQ-RBAC-004 | Assign/Revoke Role to User | 1 |
| REQ-RBAC-005 | Dynamic Permission Loading | 1 |
| REQ-RBAC-006 | Default Roles Definition | 1 |
| REQ-USER-001 | List Users (Paginated) | 1 |
| REQ-USER-002 | Get User by ID | 1 |
| REQ-USER-003 | Update User | 1 |
| REQ-USER-004 | Deactivate User (Soft Delete) | 1 |
| REQ-USER-006 | Self-Profile Management | 1 |
| REQ-USER-007 | Change Own Password | 1 |
| REQ-AUDIT-001 | Log Critical Actions | 1 |
| REQ-AUDIT-002 | View Audit Logs | 1 |
| REQ-SETTINGS-001 | Global Settings | 1 |
| REQ-SETTINGS-002 | Update Settings | 1 |
| REQ-MEDIA-001 | Upload Media | 2 |
| REQ-MEDIA-002 | Storage Abstraction | 2 |
| REQ-MEDIA-003 | List Media (Paginated) | 2 |
| REQ-MEDIA-004 | Get Media by ID | 2 |
| REQ-MEDIA-005 | Delete Media | 2 |
| REQ-MEDIA-006 | Media URL Access | 2 |
| REQ-MEDIATYPE-001 | Media Type Definition | 2 |
| REQ-MEDIATYPE-002 | Extensibility via Registry | 2 |
| REQ-LAYOUT-001 | Create Layout | 2 |
| REQ-LAYOUT-003 | Add/Update/Delete Zone | 2 |
| REQ-LAYOUT-004 | Drag & Drop Editor (Frontend) | 2 |
| REQ-LAYOUT-005 | Layout Templates | 2 |
| REQ-LAYOUT-006 | Publish Layout | 2 |
| REQ-LAYOUT-007 | Assign Layout to Screen | 2 |
| REQ-PLAYLIST-001 | Create Playlist | 2 |
| REQ-PLAYLIST-002 | Add Items to Playlist | 2 |
| REQ-PLAYLIST-003 | Assign Playlist to Zone | 2 |
| REQ-SCREEN-001 | Generate Pairing Code | 3 |
| REQ-SCREEN-002 | Pair Screen | 3 |
| REQ-SCREEN-003 | Screen Re-Identification | 3 |
| REQ-PLAYER-001 | Load Layout | 3 |
| REQ-PLAYER-002 | Render Widgets and Playlists | 3 |
| REQ-PLAYER-003 | Playlist Rotation | 3 |
| REQ-PLAYER-004 | WebSocket Real-time Updates | 3 |
| REQ-PLAYER-005 | Auto-Run on Load | 3 |
| REQ-PLAYER-006 | Auto-Fullscreen (with User Gesture) | 3 |
| REQ-PLAYER-007 | Kiosk Mode Documentation | 3 |
| REQ-HEARTBEAT-001 | Send Heartbeat | 3 |
| REQ-HEARTBEAT-002 | Detect Offline Screen | 3 |
| REQ-HEARTBEAT-003 | Screen Status in Dashboard | 3 |
| REQ-QUEUE-001 | Queue Widget Component | 3 |
| REQ-QUEUE-002 | Legacy Queue Endpoint Compatibility | 3 |
| REQ-QUEUE-003 | Test Legacy Queue Flow | 3 |
| REQ-DASHBOARD-001 | Overview Stats | 4 |
| REQ-DASHBOARD-002 | Screen List/Grid | 4 |
| REQ-DASHBOARD-003 | Screen Detail View (Simplified) | 4 |
| REQ-DASHBOARD-004 | Remote Actions | 4 |
| REQ-TEST-001 | Unit Tests for Auth | 4 |
| REQ-TEST-002 | Integration Tests for RBAC | 4 |
| REQ-TEST-003 | E2E Test: Queue Calling | 4 |
| REQ-TEST-004 | E2E Test: Layout Publish to Player | 4 |
| REQ-DEPLOY-001 | Environment Configuration | 4 |
| REQ-DEPLOY-002 | Database Migration on Deploy | 4 |
| REQ-DEPLOY-003 | Frontend Deployment | 4 |
| REQ-DEPLOY-004 | Backend Deployment | 4 |
| REQ-DOC-001 | Installation Guide | 4 |
| REQ-DOC-002 | API Documentation | 4 |
| REQ-DOC-003 | Player Setup Guide | 4 |
| REQ-DOC-004 | User Guide (CMS) | 4 |
| REQ-TENANT-001 | Tenant Isolation | Cross-cutting |
| REQ-TENANT-002 | Default Tenant Setup | Cross-cutting |
| REQ-I18N-002 | Frontend i18n Setup | Cross-cutting |
| REQ-ERROR-001 | Global Exception Filter | Cross-cutting |
| REQ-SEC-002 | XSS Prevention | Cross-cutting |
| REQ-SEC-003 | CORS Configuration | Cross-cutting |
| REQ-SEC-004 | Helmet & Security Headers | Cross-cutting |

**TOTAL REQUIREMENTS: 81**

### Breakdown by Week:
- **Week 1:** 25 requirements (DB, Auth, RBAC, User, Audit, Settings)
- **Week 2:** 17 requirements (Media, MediaType, Layout, Playlist)
- **Week 3:** 16 requirements (Screen, Player, Heartbeat, Queue)
- **Week 4:** 16 requirements (Dashboard, Test, Deploy, Doc)
- **Cross-cutting:** 7 requirements (Tenant, i18n, Error, Security)

---

## 📝 Reviewer Checklist

Please confirm:
- [ ] Scope aligns with 1-month timeline and solo developer capacity
- [ ] Critical features (auth, RBAC, layout, player, queue compat) are covered
- [ ] Deferred features are acceptable to skip for MVP
- [ ] Requirements are clear and testable (EARS format correct)
- [ ] No showstopper requirements missing
- [ ] Database migration to MySQL acceptable (data loss OK for fresh start)
- [ ] Deployment targets (Vercel + Railway + MySQL) acceptable
- [ ] Token security approach (SHA-256 for refresh/screen tokens, bcrypt for passwords) acceptable
- [ ] 18-table limit and deferred tables list acceptable
- [ ] Buffer time (3-4 days at END of Week 4) acceptable

**Approval Signature:** ___________  
**Date:** ___________  

---

**END OF REQUIREMENTS SPECIFICATION**
