# 🎨 Design Document - S7S CMS Digital Signage (Month 1 MVP)

**Version:** 1.0  
**Date:** 2024-11-19  
**Timeline:** 1 month (4 weeks)  
**Status:** ⏸️ PENDING APPROVAL  
**Dependencies:** Requirements v1.1 (approved)

---

## 📐 Document Purpose

This design document translates requirements into concrete technical decisions:
- Database schema (ERD with 18 tables max)
- API contracts (REST endpoints + WebSocket events)
- System architecture (N-tier, no over-engineering)
- Module breakdown aligned with 4-week schedule

**Design Principles for MVP:**
- ✅ Direct database queries (no Redis cache)
- ✅ Synchronous operations (no job queue)
- ✅ Monolithic backend (no microservices)
- ✅ Local or S3 storage (no CDN)
- ✅ Single-region deployment
- ❌ Avoid premature optimization
- ❌ No features beyond requirements

---

## 🗄️ Database Design (MySQL 8.0+)

### ERD (Mermaid)

```mermaid
erDiagram
    tenants ||--o{ users : "has"
    tenants ||--o{ roles : "has"
    tenants ||--o{ media_assets : "has"
    tenants ||--o{ layouts : "has"
    tenants ||--o{ playlists : "has"
    tenants ||--o{ screens : "has"
    tenants ||--o{ screen_pairing_codes : "has"
    tenants ||--o{ queue_slots : "has"
    tenants ||--o{ audit_logs : "has"
    
    users ||--o{ user_roles : "has"
    users ||--o{ refresh_tokens : "has"
    roles ||--o{ user_roles : "assigned_to"
    roles ||--o{ role_permissions : "has"
    permissions ||--o{ role_permissions : "granted_in"
    
    layouts ||--o{ layout_zones : "contains"
    layouts ||--o{ screens : "assigned_to"
    playlists ||--o{ playlist_items : "contains"
    media_assets ||--o{ playlist_items : "used_in"
    playlists ||--o{ layout_zones : "displayed_in"
    media_types ||--o{ layout_zones : "defines_widget"

    tenants {
        string id PK "DEFAULT"
        string name "Default Organization"
        string api_key_hash "SHA-256, nullable"
        datetime created_at
        datetime updated_at
    }

    users {
        string id PK "UUID"
        string tenant_id FK
        string email "unique per tenant"
        string password_hash "bcrypt"
        string name
        boolean must_change_password "default false"
        datetime deleted_at "soft delete"
        datetime created_at
        datetime updated_at
    }

    roles {
        string id PK "UUID"
        string tenant_id FK
        string name "unique per tenant"
        string description "nullable"
        datetime created_at
        datetime updated_at
    }

    permissions {
        string id PK "UUID"
        string name "unique global, e.g. user:read"
        string description "nullable"
        datetime created_at
    }

    user_roles {
        string user_id FK
        string role_id FK
        datetime created_at
    }

    role_permissions {
        string role_id FK
        string permission_id FK
        datetime created_at
    }

    refresh_tokens {
        string id PK "UUID"
        string user_id FK
        string token_hash "SHA-256, indexed"
        datetime expires_at
        datetime created_at
    }

    audit_logs {
        string id PK "UUID"
        string tenant_id FK
        string user_id "nullable FK"
        string action "CREATE, UPDATE, DELETE, LOGIN"
        string resource_type "User, Layout, Screen"
        string resource_id "nullable"
        json changes "old/new values"
        string ip_address
        string user_agent
        datetime created_at
    }

    settings {
        string id PK "UUID"
        string key "unique, e.g. app.name"
        string value "JSON string"
        string scope "global or tenant"
        string tenant_id "nullable FK"
        datetime created_at
        datetime updated_at
    }

    media_assets {
        string id PK "UUID"
        string tenant_id FK
        string filename
        string url "storage URL"
        string type "image or video"
        string mime_type "image/jpeg, video/mp4"
        int size_bytes
        int duration_sec "nullable, for video"
        datetime deleted_at "soft delete"
        datetime created_at
        datetime updated_at
    }

    media_types {
        string id PK "UUID"
        string name "image, video, running_text, datetime, queue_widget"
        json config_schema "JSON Schema for validation"
        datetime created_at
    }

    layouts {
        string id PK "UUID"
        string tenant_id FK
        string name "unique per tenant"
        string status "draft or published"
        int resolution_width "default 1920"
        int resolution_height "default 1080"
        string orientation "landscape or portrait"
        json layout_snapshot "zones snapshot when published"
        datetime deleted_at "soft delete"
        datetime created_at
        datetime updated_at
        string created_by FK "users.id"
        string updated_by FK "users.id"
    }

    layout_zones {
        string id PK "UUID"
        string layout_id FK
        string name "Zone 1"
        int x "position"
        int y "position"
        int width
        int height
        int z_index "default 0"
        json zone_config "background, border, opacity, padding"
        string widget_type "nullable, running_text | datetime | queue_widget"
        json widget_config "nullable, validated against media_types schema"
        string playlist_id "nullable FK, XOR with widget_type"
        datetime created_at
        datetime updated_at
    }

    playlists {
        string id PK "UUID"
        string tenant_id FK
        string name
        datetime created_at
        datetime updated_at
    }

    playlist_items {
        string id PK "UUID"
        string playlist_id FK
        string media_asset_id FK
        int duration_sec
        int order_index
        datetime created_at
    }

    screens {
        string id PK "UUID"
        string tenant_id FK
        string name "Screen-{random}"
        string token_hash "SHA-256, indexed"
        string status "online or offline"
        string active_layout_id "nullable FK layouts.id"
        datetime last_seen
        json metadata "resolution, browser_info, player_version"
        datetime created_at
        datetime updated_at
    }

    screen_pairing_codes {
        string id PK "UUID"
        string tenant_id FK
        string code "6-digit alphanumeric"
        datetime expires_at "10 minutes"
        datetime created_at
    }

    queue_slots {
        int id PK "auto_increment, legacy compatibility"
        string tenant_id FK "mapped from client_id"
        string client_id "legacy field, kept for compatibility"
        int slot_number "1-5"
        string loket_name
        string current_number
        datetime updated_at
    }
```

---

### Table Details & Indexes

#### 1. **tenants** (global table, no tenant_id)
- **Columns:**
  - `id` VARCHAR(50) PRIMARY KEY
  - `name` VARCHAR(255) NOT NULL
  - `api_key_hash` VARCHAR(64) NULL COMMENT 'SHA-256 hash for queue endpoint auth'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)

---

#### 2. **users** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `email` VARCHAR(255) NOT NULL
  - `password_hash` VARCHAR(255) NOT NULL COMMENT 'bcrypt'
  - `name` VARCHAR(255) NOT NULL
  - `must_change_password` BOOLEAN DEFAULT FALSE
  - `deleted_at` TIMESTAMP NULL COMMENT 'soft delete'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_users_email` (`email`) COMMENT 'Global unique, login tidak butuh tenant'
  - INDEX `idx_users_tenant_id` (`tenant_id`)
  - INDEX `idx_users_deleted_at` (`deleted_at`)
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE
- **Note:** Email unique global (not per tenant). Tenant determined from user record after login.

---

#### 3. **roles** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `name` VARCHAR(100) NOT NULL
  - `description` TEXT NULL
  - `is_system` BOOLEAN DEFAULT FALSE COMMENT 'System roles cannot be deleted'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_roles_name_tenant` (`name`, `tenant_id`)
  - INDEX `idx_roles_tenant_id` (`tenant_id`)
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE
- **Note:** Layout name uniqueness checked in application code (soft delete conflicts).

---

#### 4. **permissions** (global table)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `name` VARCHAR(100) NOT NULL UNIQUE COMMENT 'e.g. user:read'
  - `description` TEXT NULL
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_permissions_name` (`name`)

---

#### 5. **user_roles** (join table)
- **Columns:**
  - `user_id` VARCHAR(36) NOT NULL
  - `role_id` VARCHAR(36) NOT NULL
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`user_id`, `role_id`)
  - INDEX `idx_user_roles_role_id` (`role_id`)
- **Foreign Keys:**
  - `user_id` REFERENCES `users(id)` ON DELETE CASCADE
  - `role_id` REFERENCES `roles(id)` ON DELETE CASCADE

---

#### 6. **role_permissions** (join table)
- **Columns:**
  - `role_id` VARCHAR(36) NOT NULL
  - `permission_id` VARCHAR(36) NOT NULL
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`role_id`, `permission_id`)
  - INDEX `idx_role_permissions_permission_id` (`permission_id`)
- **Foreign Keys:**
  - `role_id` REFERENCES `roles(id)` ON DELETE CASCADE
  - `permission_id` REFERENCES `permissions(id)` ON DELETE CASCADE

---

#### 7. **refresh_tokens** (global, user_id reference)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `user_id` VARCHAR(36) NOT NULL
  - `token_hash` VARCHAR(64) NOT NULL COMMENT 'SHA-256, indexed for lookup'
  - `expires_at` TIMESTAMP NOT NULL
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_refresh_tokens_token_hash` (`token_hash`)
  - INDEX `idx_refresh_tokens_user_id` (`user_id`)
  - INDEX `idx_refresh_tokens_expires_at` (`expires_at`) COMMENT 'for cleanup cron'
- **Foreign Keys:**
  - `user_id` REFERENCES `users(id)` ON DELETE CASCADE

---

#### 8. **audit_logs** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `user_id` VARCHAR(36) NULL
  - `action` ENUM('CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'PUBLISH') NOT NULL
  - `resource_type` VARCHAR(50) NOT NULL COMMENT 'User, Layout, Screen'
  - `resource_id` VARCHAR(36) NULL
  - `changes` JSON NULL COMMENT 'old/new values diff'
  - `ip_address` VARCHAR(45) NULL COMMENT 'IPv4/IPv6'
  - `user_agent` TEXT NULL
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - INDEX `idx_audit_logs_tenant_id` (`tenant_id`)
  - INDEX `idx_audit_logs_user_id` (`user_id`)
  - INDEX `idx_audit_logs_created_at` (`created_at`)
  - INDEX `idx_audit_logs_resource` (`resource_type`, `resource_id`)
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE

---

#### 9. **settings** (global/tenant scope)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `key` VARCHAR(100) NOT NULL COMMENT 'e.g. app.name'
  - `value` TEXT NOT NULL COMMENT 'JSON string'
  - `scope` ENUM('global', 'tenant') DEFAULT 'global'
  - `tenant_id` VARCHAR(50) NULL COMMENT 'null if scope=global'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_settings_key` (`key`) COMMENT 'Tenant override deferred to post-MVP'
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE
- **Note:** Tenant-specific settings deferred. All settings global for MVP.

---

#### 10. **media_assets** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `filename` VARCHAR(255) NOT NULL
  - `storage_key` VARCHAR(500) NOT NULL COMMENT 'S3 key or file path (not full URL)'
  - `type` ENUM('image', 'video') NOT NULL
  - `mime_type` VARCHAR(100) NOT NULL
  - `size_bytes` BIGINT NOT NULL
  - `duration_sec` INT NULL COMMENT 'for video only'
  - `deleted_at` TIMESTAMP NULL COMMENT 'soft delete'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - INDEX `idx_media_assets_tenant_id` (`tenant_id`)
  - INDEX `idx_media_assets_type` (`type`)
  - INDEX `idx_media_assets_deleted_at` (`deleted_at`)
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE
- **Note:** `storage_key` stores relative path (e.g., `uploads/abc.jpg` or S3 key `media/tenant1/abc.jpg`). Full URL constructed at runtime from storage config.

---

#### 11. **media_types** (global registry)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `name` VARCHAR(50) NOT NULL UNIQUE COMMENT 'image, video, running_text, datetime, queue_widget'
  - `config_schema` JSON NOT NULL COMMENT 'JSON Schema for widget_config validation'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_media_types_name` (`name`)

---

#### 12. **layouts** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `name` VARCHAR(255) NOT NULL
  - `status` ENUM('draft', 'published') DEFAULT 'draft'
  - `resolution_width` INT DEFAULT 1920
  - `resolution_height` INT DEFAULT 1080
  - `orientation` ENUM('landscape', 'portrait') DEFAULT 'landscape'
  - `layout_snapshot` JSON NULL COMMENT 'zones + playlist items snapshot when published'
  - `is_template` BOOLEAN DEFAULT FALSE COMMENT 'Template layouts for duplication'
  - `deleted_at` TIMESTAMP NULL COMMENT 'soft delete'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  - `created_by` VARCHAR(36) NULL
  - `updated_by` VARCHAR(36) NULL
- **Indexes:**
  - PRIMARY KEY (`id`)
  - INDEX `idx_layouts_name_tenant` (`name`, `tenant_id`) COMMENT 'Uniqueness checked in app code'
  - INDEX `idx_layouts_tenant_id` (`tenant_id`)
  - INDEX `idx_layouts_status` (`status`)
  - INDEX `idx_layouts_deleted_at` (`deleted_at`)
  - INDEX `idx_layouts_is_template` (`is_template`)
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE
  - `created_by` REFERENCES `users(id)` ON DELETE SET NULL
  - `updated_by` REFERENCES `users(id)` ON DELETE SET NULL
- **Note:** Layout name uniqueness enforced in application (WHERE deleted_at IS NULL).

---

#### 13. **layout_zones** (references layout)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `layout_id` VARCHAR(36) NOT NULL
  - `name` VARCHAR(100) NOT NULL COMMENT 'Zone 1'
  - `x` INT NOT NULL COMMENT 'position in pixels relative to layout resolution'
  - `y` INT NOT NULL COMMENT 'position in pixels'
  - `width` INT NOT NULL COMMENT 'in pixels'
  - `height` INT NOT NULL COMMENT 'in pixels'
  - `z_index` INT DEFAULT 0
  - `zone_config` JSON NULL COMMENT 'background, border, opacity, padding'
  - `widget_type` VARCHAR(50) NULL COMMENT 'running_text, datetime, queue_widget'
  - `widget_config` JSON NULL COMMENT 'validated against media_types schema'
  - `playlist_id` VARCHAR(36) NULL COMMENT 'At most one of widget_type or playlist_id'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - INDEX `idx_layout_zones_layout_id` (`layout_id`)
  - INDEX `idx_layout_zones_playlist_id` (`playlist_id`)
- **Foreign Keys:**
  - `layout_id` REFERENCES `layouts(id)` ON DELETE CASCADE
  - `playlist_id` REFERENCES `playlists(id)` ON DELETE RESTRICT COMMENT 'Prevent playlist deletion if used in zone'
- **Business Rule (enforced in backend):**
  - During editing: zone can have neither widget_type nor playlist_id (empty zone allowed)
  - Before publish: zone MUST have exactly one (widget_type XOR playlist_id)
  - Backend validation rejects publish if any zone violates this rule

---

#### 14. **playlists** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `name` VARCHAR(255) NOT NULL
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - INDEX `idx_playlists_tenant_id` (`tenant_id`)
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE

---

#### 15. **playlist_items** (references playlist)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `playlist_id` VARCHAR(36) NOT NULL
  - `media_asset_id` VARCHAR(36) NOT NULL
  - `duration_sec` INT NOT NULL COMMENT 'display duration'
  - `order_index` INT NOT NULL
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - INDEX `idx_playlist_items_playlist_id` (`playlist_id`)
  - INDEX `idx_playlist_items_media_asset_id` (`media_asset_id`)
  - UNIQUE KEY `idx_playlist_items_order` (`playlist_id`, `order_index`)
- **Foreign Keys:**
  - `playlist_id` REFERENCES `playlists(id)` ON DELETE CASCADE
  - `media_asset_id` REFERENCES `media_assets(id)` ON DELETE CASCADE

---

#### 16. **screens** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `name` VARCHAR(255) NOT NULL
  - `token_hash` VARCHAR(64) NOT NULL COMMENT 'SHA-256, indexed for lookup'
  - `status` ENUM('online', 'offline') DEFAULT 'offline'
  - `active_layout_id` VARCHAR(36) NULL
  - `last_seen` TIMESTAMP NULL
  - `metadata` JSON NULL COMMENT 'resolution, browser_info, player_version'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_screens_token_hash` (`token_hash`)
  - INDEX `idx_screens_tenant_id` (`tenant_id`)
  - INDEX `idx_screens_status` (`status`)
  - INDEX `idx_screens_last_seen` (`last_seen`) COMMENT 'for offline detection cron'
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE
  - `active_layout_id` REFERENCES `layouts(id)` ON DELETE SET NULL

---

#### 17. **screen_pairing_codes** (tenant_id)
- **Columns:**
  - `id` VARCHAR(36) PRIMARY KEY (UUID)
  - `tenant_id` VARCHAR(50) NOT NULL
  - `code` VARCHAR(6) NOT NULL COMMENT '6-digit alphanumeric'
  - `expires_at` TIMESTAMP NOT NULL COMMENT '10 minutes from creation'
  - `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_screen_pairing_codes_code` (`code`)
  - INDEX `idx_screen_pairing_codes_tenant_id` (`tenant_id`)
  - INDEX `idx_screen_pairing_codes_expires_at` (`expires_at`) COMMENT 'for cleanup cron'
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE

---

#### 18. **queue_slots** (tenant_id, legacy compatibility)
- **Columns:**
  - `id` INT PRIMARY KEY AUTO_INCREMENT COMMENT 'legacy compatibility'
  - `tenant_id` VARCHAR(50) NOT NULL COMMENT 'mapped from client_id'
  - `client_id` VARCHAR(50) NOT NULL COMMENT 'legacy field, kept for compatibility'
  - `slot_number` INT NOT NULL COMMENT '1-5'
  - `loket_name` VARCHAR(100) NOT NULL
  - `current_number` VARCHAR(50) NOT NULL
  - `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
- **Indexes:**
  - PRIMARY KEY (`id`)
  - UNIQUE KEY `idx_queue_slots_client_slot` (`client_id`, `slot_number`)
  - INDEX `idx_queue_slots_tenant_id` (`tenant_id`)
- **Foreign Keys:**
  - `tenant_id` REFERENCES `tenants(id)` ON DELETE CASCADE

---

## 🔗 API Design

### REST API Endpoints

**Base URL:** `https://api.example.com/api/v1`

| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| **WEEK 1: Auth & Users** ||||
| POST | `/auth/login` | - | Login, return JWT + refresh token |
| POST | `/auth/refresh` | - | Refresh access token |
| POST | `/auth/logout` | - | Revoke refresh token |
| GET | `/users/me` | Authenticated | Get own profile |
| PUT | `/users/me/password` | Authenticated | Change own password (normal or temporary token) |
| GET | `/users` | `user:read` | List users (paginated, filtered) |
| GET | `/users/:id` | `user:read` | Get user by ID |
| POST | `/users` | `user:create` | Create user |
| PUT | `/users/:id` | `user:update` | Update user |
| DELETE | `/users/:id` | `user:delete` | Soft delete user |
| GET | `/roles` | `role:read` | List roles |
| POST | `/roles` | `role:create` | Create role |
| PUT | `/roles/:id` | `role:update` | Update role |
| DELETE | `/roles/:id` | `role:delete` | Delete role (prevent if is_system=true or users assigned) |
| POST | `/roles/:roleId/users/:userId` | `role:update` | Assign role to user |
| DELETE | `/roles/:roleId/users/:userId` | `role:update` | Revoke role from user |
| GET | `/permissions` | `role:read` | List all permissions (for role assignment UI) |
| GET | `/audit-logs` | `audit:read` | List audit logs (paginated, filtered) |
| GET | `/settings` | `settings:read` | List settings |
| PUT | `/settings/:key` | `settings:update` | Update setting |
| **WEEK 2: Media & Layouts** ||||
| POST | `/media/upload` | `media:upload` | Upload media file (multipart/form-data) |
| GET | `/media` | `media:read` | List media (paginated, filtered) |
| GET | `/media/:id` | `media:read` | Get media by ID with usage count |
| DELETE | `/media/:id` | `media:delete` | Soft delete media (check dependencies) |
| GET | `/media/:id/file` | - | Serve media file (public or token-validated) |
| POST | `/layouts` | `layout:create` | Create layout |
| GET | `/layouts` | `layout:read` | List layouts (paginated, filtered) |
| GET | `/layouts/:id` | `layout:read` | Get layout by ID with zones |
| PUT | `/layouts/:id` | `layout:update` | Update layout metadata |
| DELETE | `/layouts/:id` | `layout:delete` | Soft delete layout |
| POST | `/layouts/:id/duplicate` | `layout:create` | Duplicate layout (with zones, new name) |
| POST | `/layouts/:id/zones` | `layout:update` | Add zone to layout |
| PUT | `/layouts/:id/zones/:zoneId` | `layout:update` | Update zone |
| DELETE | `/layouts/:id/zones/:zoneId` | `layout:update` | Delete zone |
| POST | `/layouts/:id/publish` | `layout:publish` | Publish layout (snapshot zones, emit WebSocket) |
| POST | `/playlists` | `playlist:create` | Create playlist |
| GET | `/playlists` | `playlist:read` | List playlists |
| GET | `/playlists/:id` | `playlist:read` | Get playlist with items |
| PUT | `/playlists/:id` | `playlist:update` | Update playlist |
| DELETE | `/playlists/:id` | `playlist:delete` | Delete playlist |
| POST | `/playlists/:id/items` | `playlist:update` | Add items to playlist |
| DELETE | `/playlists/:id/items/:itemId` | `playlist:update` | Remove item from playlist |
| **WEEK 3: Screens & Player** ||||
| POST | `/screens/pairing-code` | `screen:create` | Generate pairing code (6-digit crypto random, 10 min expiry, rate limited 5/min/IP) |
| POST | `/screens/pair` | - | Pair screen with code (return token, rate limited 5/min/IP) |
| GET | `/screens` | `screen:read` | List screens (paginated, filtered by status) |
| GET | `/screens/:id` | `screen:read` | Get screen by ID |
| PUT | `/screens/:id` | `screen:update` | Update screen (name, layout) |
| DELETE | `/screens/:id` | `screen:delete` | Delete screen (revoke token) |
| PUT | `/screens/:id/layout` | `screen:update` | Assign layout to screen (emit WebSocket) |
| POST | `/screens/:id/reload` | `screen:control` | Send reload command (emit WebSocket) |
| POST | `/player/identify` | - | Screen identifies with token (return config) |
| GET | `/player/layout` | - | Get assigned layout for screen (token in header, returns layout_snapshot with playlist items) |
| POST | `/player/heartbeat` | - | Update last_seen and status (token in header) |
| **Legacy Endpoints (outside /api/v1)** ||||
| GET | `/api/signage/:clientId` | - | Get legacy signage config (kept for old player/operator compatibility) |
| POST | `/api/signage/:clientId/content` | - | Update legacy content (emit refresh:{clientId} event, kept for old admin compatibility) |
| POST | `/api/signage/:clientId/queue/call` | - | Legacy queue endpoint (optional X-API-Key, emit queue:{clientId} AND queue:call events) |
| **WEEK 4: Dashboard** ||||
| GET | `/dashboard/stats` | `dashboard:read` | Get dashboard stats (screen counts, media counts) |
| GET | `/health` | - | Health check (200 OK, DB connection status) |

---

### WebSocket Events

**Server:** `wss://api.example.com` (same backend, Socket.IO)

**Connection Modes:**
1. **New authenticated connection:** Token in handshake → joins room `tenant:{tenant_id}` and `screen:{screen_id}` (for screens) or `tenant:{tenant_id}` (for CMS users)
2. **Legacy connection (backward compatibility):** No token, `clientId` in handshake → joins room `tenant:{clientId}` (read-only, receives queue events only)

**Rooms:**
- `tenant:{tenant_id}` - All users and screens in tenant (new events)
- `screen:{screen_id}` - Specific screen (control commands)
- `tenant:{clientId}` - Legacy room for old players (receives `queue:{clientId}` and `refresh:{clientId}` events)

| Event | Direction | Room | Payload | Description |
|-------|-----------|------|---------|-------------|
| **Layout Management (New)** ||||||
| `layout:changed` | Server → Client | `screen:{screen_id}` | `{layoutId, zones: [...]}` | Emitted when layout is published or assigned to screen |
| **Queue System (New + Legacy)** ||||||
| `queue:call` | Server → Client | `tenant:{tenant_id}` | `{slotNumber, loketName, currentNumber, clientId}` | New event for new player |
| `queue:{clientId}` | Server → Client | `tenant:{clientId}` | `{slotNumber, loketName, currentNumber}` | Legacy event for old player (backward compatibility) |
| **Legacy Content Refresh** ||||||
| `refresh:{clientId}` | Server → Client | `tenant:{clientId}` | `{entire signage config}` | Legacy event when content updated via `/api/signage/:clientId/content` |
| **Player Control (New)** ||||||
| `player:reload` | Server → Client | `screen:{screen_id}` | `{}` | Force player to reload page |
| `player:update_config` | Server → Client | `screen:{screen_id}` | `{config: {...}}` | Update player config (future use) |

---

### Legacy WebSocket & Endpoint Compatibility

**Analysis of Existing Backend Code:**

From `backend/src/websocket/signage.gateway.ts`:
```typescript
// Connection: No authentication, accepts all clients
// Events emitted:
// - `refresh:{clientId}` with full signage config
// - `queue:{clientId}` with {slotNumber, loketName, currentNumber}
```

From `backend/src/queue/queue.controller.ts` and `backend/src/signage/signage.controller.ts`:
```typescript
// Routes:
// POST /api/signage/:clientId/queue/call
//   - Updates queue_slots table
//   - Emits queue:{clientId} event
//   - Emits refresh:{clientId} event (with updated full config)
//
// GET /api/signage/:clientId
//   - Returns signage config (videoUrls, slideUrls, runningText, scheduleTable, etc.)
//
// POST /api/signage/:clientId/content
//   - Updates signage_content table
//   - Emits refresh:{clientId} event
```

**Compatibility Strategy:**

| Legacy Component | Behavior | MVP Strategy |
|------------------|----------|--------------|
| **Legacy Player (web-player)** | Connects to WebSocket without token, listens to `queue:{clientId}` and `refresh:{clientId}` | **Keep working:** WebSocket gateway accepts connections without token, joins room `tenant:{clientId}`, emits legacy events |
| **Legacy Operator Panel** | Calls `POST /api/signage/:clientId/queue/call` without API key | **Keep working:** Endpoint accepts requests without `X-API-Key` header (backward compat), emits both `queue:{clientId}` (legacy) and `queue:call` (new) |
| **Legacy Admin (content update)** | Calls `GET /api/signage/:clientId` and `POST /api/signage/:clientId/content` | **Keep working:** Endpoints preserved, emit `refresh:{clientId}` event (old player listens, new player ignores) |
| **New Player** | Connects with screen_token, listens to `queue:call` and `layout:changed` | **New behavior:** Authenticated connection, joins `tenant:{tenant_id}` and `screen:{screen_id}`, receives new events |
| **New CMS** | Uses `/api/v1/...` endpoints, manages layouts, emits `layout:changed` | **New behavior:** Does not interact with legacy endpoints |

**clientId → tenant_id Mapping:**
- Default tenant seeded with `id = "DEFAULT"`
- Existing operator panel uses `clientId = "DEFAULT"` in URL
- Backend maps `clientId` to `tenant.id` (1:1 for MVP)
- `queue_slots` table keeps both `client_id` (legacy) and `tenant_id` (new)

**Decision: Keep Legacy Endpoints During Transition**
- **Keep:** `GET /api/signage/:clientId`, `POST /api/signage/:clientId/content`, `POST /api/signage/:clientId/queue/call`
- **Reason:** Operator panel and old player remain functional during gradual migration
- **Phase-out:** Can be deprecated post-MVP after all clients migrate to new player

**Example WebSocket client (Player):**
```javascript
// New Player (authenticated)
const socket = io('wss://api.example.com', {
  auth: { token: localStorage.getItem('screen_token') }
});

socket.on('connect', () => {
  console.log('Connected to WebSocket');
  // Backend validates token, extracts screen_id and tenant_id
  // Joins rooms: tenant:{tenant_id} and screen:{screen_id}
});

socket.on('layout:changed', (data) => {
  console.log('Layout changed:', data);
  // Reload layout_snapshot from API and re-render zones
});

socket.on('queue:call', (data) => {
  console.log('Queue called:', data);
  // Update queue widget display, trigger TTS
});

socket.on('player:reload', () => {
  window.location.reload();
});

// Legacy Player (no token)
const legacySocket = io('wss://api.example.com', {
  query: { clientId: 'DEFAULT' } // Passed in handshake
});

legacySocket.on('connect', () => {
  console.log('Legacy player connected');
  // Backend joins room: tenant:{clientId}
});

legacySocket.on('queue:DEFAULT', (data) => {
  console.log('Queue called (legacy):', data);
  // Update display, trigger TTS
});

legacySocket.on('refresh:DEFAULT', (data) => {
  console.log('Content refreshed (legacy):', data);
  // Reload entire config (old layout system)
});
```

---

## 🏗️ System Architecture

### High-Level Architecture (N-Tier)

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT LAYER                            │
├─────────────────────────────────────────────────────────────┤
│  CMS Admin (Next.js)      │  Player (React/Vite)           │
│  - User Management        │  - Pairing                     │
│  - Media Upload           │  - Layout Rendering            │
│  - Layout Editor          │  - WebSocket Listener          │
│  - Dashboard              │  - Fullscreen Mode             │
└─────────────────┬─────────────────────┬────────────────────┘
                  │ HTTPS + WebSocket    │
                  ▼                      ▼
┌─────────────────────────────────────────────────────────────┐
│                     API GATEWAY                             │
│                   (NestJS Backend)                          │
├─────────────────────────────────────────────────────────────┤
│  Auth Middleware   │  RBAC Guard   │  Rate Limiter         │
│  CORS              │  Helmet       │  Global Exception     │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                   APPLICATION LAYER                         │
│                   (NestJS Modules)                          │
├─────────────────────────────────────────────────────────────┤
│  Week 1: AuthModule, UserModule, RoleModule, AuditModule   │
│  Week 2: MediaModule, LayoutModule, PlaylistModule          │
│  Week 3: ScreenModule, PlayerModule, QueueModule            │
│  Week 4: DashboardModule                                    │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                    DATA ACCESS LAYER                        │
│                   (Prisma ORM + Services)                   │
├─────────────────────────────────────────────────────────────┤
│  PrismaService  │  StorageService (Local/S3 abstraction)   │
│  TenantFilter   │  PermissionCache (in-memory)             │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                   PERSISTENCE LAYER                         │
├─────────────────────────────────────────────────────────────┤
│  MySQL 8.0+ (18 tables)   │  File Storage (Local or S3)    │
└─────────────────────────────────────────────────────────────┘
```

**Key Design Decisions:**
- **No Redis:** Permissions cached in-memory (NestJS cache-manager with TTL 5 minutes)
- **No Job Queue:** Synchronous operations sufficient for 10-50 screens
- **No CDN:** Direct media serving from backend or S3
- **Monolithic:** Single NestJS app, all modules in one process
- **WebSocket:** Socket.IO for simplicity (rooms, namespaces, reconnect handling)

---

### Module Breakdown (Backend)

#### **Week 1 Modules**

**1. AuthModule**
- **Services:** AuthService
- **Controllers:** AuthController (`/api/v1/auth`)
- **Responsibilities:**
  - Login (password verification, JWT generation, refresh token creation)
  - Token refresh (validate hash, issue new access token)
  - Logout (revoke refresh token)
- **Dependencies:** UserModule, PrismaService, JwtService

**2. UserModule**
- **Services:** UserService
- **Controllers:** UserController (`/api/v1/users`)
- **Responsibilities:**
  - CRUD users (create, list, get, update, soft delete)
  - Password change (normal and temporary token)
  - Profile management (`/users/me`)
- **Dependencies:** RoleModule, AuditModule, PrismaService

**3. RoleModule**
- **Services:** RoleService, PermissionService
- **Controllers:** RoleController (`/api/v1/roles`)
- **Responsibilities:**
  - CRUD roles
  - Assign/revoke roles to users
  - Load permissions from database
  - RBAC guard (permission check decorator)
- **Dependencies:** PrismaService

**4. AuditModule**
- **Services:** AuditService
- **Controllers:** AuditController (`/api/v1/audit-logs`)
- **Responsibilities:**
  - Log actions (async, non-blocking)
  - Query audit logs (paginated, filtered)
- **Dependencies:** PrismaService

**5. SettingsModule**
- **Services:** SettingsService
- **Controllers:** SettingsController (`/api/v1/settings`)
- **Responsibilities:**
  - Load settings on startup
  - Get/update settings
  - Cache settings in-memory (refresh on update)
- **Dependencies:** PrismaService

---

#### **Week 2 Modules**

**6. MediaModule**
- **Services:** MediaService, StorageService (interface)
- **Controllers:** MediaController (`/api/v1/media`)
- **Responsibilities:**
  - Upload media (multer, file validation)
  - List/get/delete media
  - Serve media files
  - Storage abstraction (LocalStorageService, S3StorageService)
- **Dependencies:** PrismaService, StorageService

**7. LayoutModule**
- **Services:** LayoutService, LayoutZoneService
- **Controllers:** LayoutController (`/api/v1/layouts`)
- **Responsibilities:**
  - CRUD layouts
  - CRUD zones (validate widget XOR playlist)
  - Publish layout (snapshot to JSON, emit WebSocket)
  - Validate widget_config against media_types schema
- **Dependencies:** PrismaService, PlaylistModule, WebSocketModule

**8. PlaylistModule**
- **Services:** PlaylistService
- **Controllers:** PlaylistController (`/api/v1/playlists`)
- **Responsibilities:**
  - CRUD playlists
  - Add/remove items from playlist
- **Dependencies:** PrismaService, MediaModule

---

#### **Week 3 Modules**

**9. ScreenModule**
- **Services:** ScreenService
- **Controllers:** ScreenController (`/api/v1/screens`)
- **Responsibilities:**
  - Generate pairing code
  - Pair screen (validate code, create screen, return token)
  - CRUD screens
  - Assign layout to screen (emit WebSocket)
  - Remote actions (reload, update config)
- **Dependencies:** PrismaService, LayoutModule, WebSocketModule

**10. PlayerModule**
- **Services:** PlayerService
- **Controllers:** PlayerController (`/api/v1/player`)
- **Responsibilities:**
  - Identify screen (validate token hash, return config)
  - Get layout for screen
  - Heartbeat (update last_seen, status)
- **Dependencies:** PrismaService, ScreenModule

**11. QueueModule**
- **Services:** QueueService
- **Controllers:** QueueController (`/api/signage/:clientId/queue`)
- **Responsibilities:**
  - Legacy queue endpoint (validate optional API key, update queue_slots)
  - Emit WebSocket events (new: `queue:call`, legacy: `queue:{clientId}`)
- **Dependencies:** PrismaService, WebSocketModule

**12. WebSocketModule (Cross-cutting)**
- **Gateways:** AppGateway (Socket.IO)
- **Responsibilities:**
  - Handle client connections (new: JWT/screen_token, legacy: clientId in query)
  - Authenticate new connections, extract tenant_id and screen_id
  - Join rooms:
    - New screens: `tenant:{tenant_id}`, `screen:{screen_id}`
    - New CMS users: `tenant:{tenant_id}`
    - Legacy players: `tenant:{clientId}` (no auth)
  - Emit events (layout:changed, queue:call, queue:{clientId}, refresh:{clientId}, player:reload)
  - Configure Socket.IO CORS separately (may differ from HTTP CORS)
- **Dependencies:** AuthModule, ScreenModule

---

#### **Week 4 Modules**

**13. DashboardModule**
- **Services:** DashboardService
- **Controllers:** DashboardController (`/api/v1/dashboard`)
- **Responsibilities:**
  - Aggregate stats (screen counts by status, media counts)
  - Screen list with status
- **Dependencies:** PrismaService, ScreenModule, MediaModule

**14. HealthModule (Cross-cutting)**
- **Controllers:** HealthController (`/health`)
- **Responsibilities:**
  - Health check endpoint (DB connection, uptime)
- **Dependencies:** PrismaService

---

### Module Breakdown (Frontend)

#### **CMS Admin (Next.js App Router)**

**Routes:**
```
/cms
├── /login               (public)
├── /dashboard           (dashboard:read)
├── /users               (user:read)
│   └── /create          (user:create)
│   └── /[id]/edit       (user:update)
├── /roles               (role:read)
├── /media               (media:read)
│   └── /upload          (media:upload)
├── /layouts             (layout:read)
│   └── /create          (layout:create)
│   └── /[id]/edit       (layout:update)
├── /playlists           (playlist:read)
├── /screens             (screen:read)
│   └── /pair            (screen:create)
└── /settings            (settings:read)
```

**Shared Components:**
- `AuthProvider` (context for JWT, permissions)
- `PermissionGuard` (HOC for route protection)
- `Sidebar` (navigation with permission-based menu)
- `DataTable` (reusable paginated table)
- `FormFields` (reusable form inputs)

**State Management:**
- React Context for auth state
- TanStack Query (react-query) for data fetching, caching, pagination
- Zustand (optional, for complex UI state like layout editor)

**UI Library:**
- Tailwind CSS + shadcn/ui (or similar component library)

---

#### **Player (React + Vite)**

**Components:**
```
/player
├── App.tsx                 (main entry)
├── PairingScreen.tsx       (enter code, pair)
├── PlayerCanvas.tsx        (render layout zones)
├── widgets/
│   ├── ImageWidget.tsx
│   ├── VideoWidget.tsx
│   ├── RunningTextWidget.tsx
│   ├── DateTimeWidget.tsx
│   └── QueueWidget.tsx
└── hooks/
    ├── useWebSocket.ts     (connect, listen to events)
    ├── useLayout.ts        (fetch layout, re-render on change)
    └── useFullscreen.ts    (handle fullscreen button)
```

**Rendering Strategy:**
- **Coordinates:** Zones use pixel coordinates relative to layout resolution (e.g., x=100, y=200 in 1920x1080 layout)
- **Player Scaling:** Player reads screen resolution (window.innerWidth/innerHeight), calculates scale factor:
  ```javascript
  const scaleX = window.innerWidth / layout.resolution_width;
  const scaleY = window.innerHeight / layout.resolution_height;
  const scale = Math.min(scaleX, scaleY); // Maintain aspect ratio (letterbox if needed)
  ```
- Each zone rendered with CSS `transform: scale(${scale})` or recalculated coordinates
- **Layout Snapshot:** Player reads `layout_snapshot` JSON (not live zones table)
  - Snapshot includes: zones array, widget configs, playlist items (media URLs + durations)
  - Changes to playlist or zones apply to player only after layout is re-published
- Widget registry (map widget_type to component)
- Playlist rotation: `setInterval` or `setTimeout` chain

**Optimization:**
- Preload next playlist item in background
- Use `<video preload="auto">` and `<img loading="eager">`
- No Service Worker (offline caching deferred)

---

## 🔄 Queue System Compatibility Strategy

**Goal:** Existing operator panel (`/operator`) must continue to work without modification.

### Mapping Legacy to New Structure

| Legacy Concept | New Concept | Mapping |
|----------------|-------------|---------|
| `clientId` (string) | `tenant_id` (FK) | 1:1 mapping, `clientId` = `tenant.id` for default tenant ("DEFAULT") |
| `queue_slots` table | Same table | Keep `client_id` column, add `tenant_id` column |
| Endpoint `/api/signage/:clientId/queue/call` | Same endpoint | Accept optional `X-API-Key` header, emit both legacy and new events |
| WebSocket event `queue:{clientId}` | New event `queue:call` | Emit both events to maintain compatibility |
| Legacy WebSocket connection | No authentication | Accept connections without token, join room `tenant:{clientId}`, receive legacy events only |

### Implementation Details

**1. Database:**
```sql
-- queue_slots table keeps both columns
CREATE TABLE queue_slots (
  id INT PRIMARY KEY AUTO_INCREMENT,
  tenant_id VARCHAR(50) NOT NULL,  -- NEW: mapped from client_id
  client_id VARCHAR(50) NOT NULL,  -- LEGACY: kept for compatibility
  slot_number INT NOT NULL,
  loket_name VARCHAR(100) NOT NULL,
  current_number VARCHAR(50) NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY (client_id, slot_number),
  INDEX (tenant_id),
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);
```

**2. API Endpoint (from existing code):**
```typescript
// POST /api/signage/:clientId/queue/call
@Post(':clientId/queue/call')
async callQueue(
  @Param('clientId') clientId: string,
  @Headers('x-api-key') apiKey: string | undefined,
  @Body() dto: { slotNumber: number; loketName: string; currentNumber: string },
) {
  // 1. Map clientId to tenant_id (1:1 mapping for MVP)
  const tenant = await this.prisma.tenant.findUnique({ where: { id: clientId } });
  if (!tenant) throw new NotFoundException('Client not found');

  // 2. Validate API key if provided
  if (apiKey) {
    const hash = crypto.createHash('sha256').update(apiKey).digest('hex');
    if (tenant.api_key_hash !== hash) {
      throw new UnauthorizedException('Invalid API key');
    }
  }
  // If no API key, allow (backwards compatibility)

  // 3. Update queue_slots table (upsert)
  await this.prisma.queueSlot.upsert({
    where: { client_id_slot_number: { client_id: clientId, slot_number: dto.slotNumber } },
    update: { current_number: dto.currentNumber, loket_name: dto.loketName, updated_at: new Date() },
    create: {
      tenant_id: tenant.id,
      client_id: clientId,
      slot_number: dto.slotNumber,
      loket_name: dto.loketName,
      current_number: dto.currentNumber,
    },
  });

  // 4. Emit WebSocket events (both legacy and new)
  // New event to room tenant:{tenant_id}
  this.websocketGateway.server
    .to(`tenant:${tenant.id}`)
    .emit('queue:call', { slotNumber: dto.slotNumber, loketName: dto.loketName, currentNumber: dto.currentNumber, clientId });
  
  // Legacy event to room tenant:{clientId} (for old players)
  this.websocketGateway.server
    .to(`tenant:${clientId}`)
    .emit(`queue:${clientId}`, { slotNumber: dto.slotNumber, loketName: dto.loketName, currentNumber: dto.currentNumber });

  // 5. Legacy refresh event (from existing code, for old player full config reload)
  const config = await this.signageService.getSignageConfig(clientId);
  this.websocketGateway.server
    .to(`tenant:${clientId}`)
    .emit(`refresh:${clientId}`, config);

  return { success: true };
}
```

**3. WebSocket Gateway (from existing code):**
```typescript
@WebSocketGateway({ cors: { origin: '*' } })
export class SignageGateway {
  handleConnection(client: Socket) {
    // New connection mode: authenticated with token
    const token = client.handshake.auth?.token;
    if (token) {
      // Validate token, extract screen_id/tenant_id, join rooms
      const { screenId, tenantId } = this.validateToken(token);
      client.join(`tenant:${tenantId}`);
      client.join(`screen:${screenId}`);
      console.log(`✅ Authenticated client joined: tenant:${tenantId}, screen:${screenId}`);
    } else {
      // Legacy connection mode: no token, clientId in query
      const clientId = client.handshake.query?.clientId as string;
      if (clientId) {
        client.join(`tenant:${clientId}`);
        console.log(`✅ Legacy client joined: tenant:${clientId}`);
      } else {
        console.warn(`⚠️ Client connected without token or clientId: ${client.id}`);
      }
    }
  }
}
```

**4. Legacy Content Endpoints (kept for transition):**
```typescript
// GET /api/signage/:clientId
@Get(':clientId')
async getSignageConfig(@Param('clientId') clientId: string) {
  // Returns legacy config (videoUrls, slideUrls, runningText, scheduleTable, etc.)
  const config = await this.signageService.getSignageConfig(clientId);
  return { data: config };
}

// POST /api/signage/:clientId/content
@Post(':clientId/content')
async updateContent(
  @Param('clientId') clientId: string,
  @Body() data: { videoUrls?, slideUrls?, runningText?, scheduleTable?, backgroundUrl? },
) {
  // Update signage_content table (legacy table, kept for old admin compatibility)
  const updated = await this.signageService.updateSignageContent(clientId, data);
  
  // Emit refresh:{clientId} event (old player listens)
  const config = await this.signageService.getSignageConfig(clientId);
  this.websocketGateway.emitRefresh(clientId, config);

  return { message: 'Content updated successfully', data: updated };
}
```

**5. Operator Panel Integration:**
- **Current behavior:** Operator panel calls `POST /api/signage/DEFAULT/queue/call` with body `{slotNumber, loketName, currentNumber}`
- **No changes required:** Endpoint accepts requests without `X-API-Key` header
- **Future:** Can add API key to operator panel config (optional security enhancement)

**6. Migration Path:**
- **Phase 1 (MVP):** Both old and new players work simultaneously
  - Old player: Connects without token, listens to `queue:{clientId}` and `refresh:{clientId}`
  - New player: Connects with token, listens to `queue:call` and `layout:changed`
- **Phase 2 (Post-MVP):** Gradually migrate all screens to new player
- **Phase 3 (Future):** Deprecate legacy endpoints and events after 100% migration

---

## 📦 Technology Stack

### Backend
- **Framework:** NestJS 10.x (TypeScript)
- **ORM:** Prisma 5.x (MySQL connector)
- **Database:** MySQL 8.0+
- **Authentication:** JWT (@nestjs/jwt), bcrypt, crypto (SHA-256)
- **WebSocket:** Socket.IO (@nestjs/websockets, @nestjs/platform-socket.io)
- **File Upload:** multer (@nestjs/platform-express)
- **Validation:** class-validator, class-transformer
- **Documentation:** Swagger (@nestjs/swagger)
- **Cron Jobs:** @nestjs/schedule (offline detection, pairing code cleanup)
- **Testing:** Jest (unit), Supertest (integration)
- **Soft Delete:** Prisma extension or query helper (WHERE deleted_at IS NULL)

### Frontend (CMS)
- **Framework:** Next.js 14.x (App Router)
- **Language:** TypeScript
- **UI:** Tailwind CSS, shadcn/ui
- **State:** React Context, TanStack Query
- **HTTP Client:** fetch (native) or axios
- **WebSocket Client:** socket.io-client

### Frontend (Player)
- **Framework:** React 18.x + Vite
- **Language:** TypeScript
- **WebSocket Client:** socket.io-client
- **TTS:** Web Speech API (existing util from legacy player)

### Storage
- **Development:** Local file system (`./uploads/`)
- **Staging/Production:** S3-Compatible (AWS S3, Cloudflare R2, MinIO) OR persistent volume (not ephemeral disk)
  - **Railway/Render:** Ephemeral disk (files lost on restart) → Must use S3 or volume mount
  - **VPS/Self-hosted:** Can use local disk with backup strategy
- **Implementation:** 
  - `storage_key` column stores relative path (e.g., `uploads/abc.jpg`) or S3 key (e.g., `media/tenant1/abc.jpg`)
  - Full URL constructed at runtime: `${STORAGE_BASE_URL}/${storage_key}` or S3 presigned URL

### Deployment
- **Frontend (CMS):** Vercel (or Netlify)
- **Frontend (Player):** Same as CMS (served as static site)
- **Backend:** Railway, Render, or VPS (PM2, Docker)
- **Database:** Railway MySQL, AWS RDS, DigitalOcean Managed Database

---

## 🛠️ Implementation Approaches

### Soft Delete with Prisma

Prisma does not natively support soft deletes with WHERE clauses on UNIQUE constraints. Two approaches:

**Approach 1: Prisma Middleware (Global Filter)**
```typescript
// In PrismaService or dedicated middleware
prisma.$use(async (params, next) => {
  if (params.model === 'User' || params.model === 'MediaAsset' || params.model === 'Layout') {
    // Inject deleted_at IS NULL filter for queries
    if (params.action === 'findUnique' || params.action === 'findMany') {
      params.args.where = { ...params.args.where, deleted_at: null };
    }
    // Transform delete to update
    if (params.action === 'delete') {
      params.action = 'update';
      params.args.data = { deleted_at: new Date() };
    }
  }
  return next(params);
});
```

**Approach 2: Repository Pattern with Helper**
```typescript
// UserRepository (wraps Prisma)
class UserRepository {
  async findMany(where) {
    return this.prisma.user.findMany({ where: { ...where, deleted_at: null } });
  }
  
  async softDelete(id) {
    return this.prisma.user.update({ where: { id }, data: { deleted_at: new Date() } });
  }
}
```

**Recommendation:** Approach 1 (Prisma middleware) for global behavior, with option to bypass via explicit `include_deleted` param.

---

### Cron Jobs with @nestjs/schedule

**Offline Detection Cron:**
```typescript
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class ScreenService {
  @Cron(CronExpression.EVERY_MINUTE) // Runs every 60 seconds
  async detectOfflineScreens() {
    const threshold = await this.settingsService.get('player.offline_threshold_sec'); // 90 sec
    const cutoff = new Date(Date.now() - threshold * 1000);
    
    await this.prisma.screen.updateMany({
      where: {
        last_seen: { lt: cutoff },
        status: 'online',
      },
      data: { status: 'offline' },
    });
  }
}
```

**Pairing Code Cleanup Cron:**
```typescript
@Cron(CronExpression.EVERY_10_MINUTES)
async cleanupExpiredPairingCodes() {
  await this.prisma.screenPairingCode.deleteMany({
    where: { expires_at: { lt: new Date() } },
  });
}
```

**Expired Refresh Token Cleanup Cron:**
```typescript
@Cron(CronExpression.EVERY_HOUR)
async cleanupExpiredRefreshTokens() {
  await this.prisma.refreshToken.deleteMany({
    where: { expires_at: { lt: new Date() } },
  });
}
```

---

### Layout Snapshot Structure

When layout is published, `layout_snapshot` JSON stores complete data for player rendering:

```json
{
  "layoutId": "uuid",
  "resolution": { "width": 1920, "height": 1080 },
  "orientation": "landscape",
  "zones": [
    {
      "id": "zone-uuid",
      "name": "Zone 1",
      "x": 0,
      "y": 0,
      "width": 1920,
      "height": 200,
      "zIndex": 0,
      "config": { "background": "#000", "opacity": 1 },
      "widget": {
        "type": "running_text",
        "config": { "text": "Breaking News", "speed": 50, "color": "#FFF" }
      }
    },
    {
      "id": "zone-uuid-2",
      "name": "Zone 2",
      "x": 0,
      "y": 200,
      "width": 1920,
      "height": 880,
      "zIndex": 0,
      "playlist": {
        "id": "playlist-uuid",
        "items": [
          {
            "id": "item-uuid",
            "mediaAssetId": "media-uuid",
            "url": "https://s3.../media/abc.jpg",
            "type": "image",
            "duration": 10,
            "order": 0
          },
          {
            "id": "item-uuid-2",
            "mediaAssetId": "media-uuid-2",
            "url": "https://s3.../media/video.mp4",
            "type": "video",
            "duration": 30,
            "order": 1
          }
        ]
      }
    }
  ],
  "publishedAt": "2024-11-19T10:00:00Z"
}
```

**Key Points:**
- Player reads `layout_snapshot`, NOT `layout_zones` table
- Snapshot includes media URLs (resolved from `storage_key` at publish time)
- Changes to zones or playlist items do NOT affect player until layout is re-published
- Deleting playlist or media after publish does NOT break player (snapshot immutable)

### Unit Tests (Week 1-4, alongside implementation)
- **Auth:** Login success/fail, token generation/validation, password hashing
- **RBAC:** Permission check, role assignment, dynamic loading
- **Media:** File validation, storage service mock
- **Layout:** Zone validation (widget XOR playlist), publish snapshot
- **Queue:** Client mapping, event emission

**Coverage:** No specific target, focus on critical paths.

### Integration Tests (Week 4)
- **Auth Flow:** Login → access protected endpoint → success/403 based on role
- **RBAC:** Assign role → user gains permission → access granted
- **Layout Publish:** Create layout → add zone → publish → snapshot created
- **Queue Calling:** Call endpoint → WebSocket event emitted → queue_slots updated

### E2E Tests (Week 4, API + WebSocket only)
- **REQ-TEST-003:** Queue calling flow (API + WebSocket mock client)
- **REQ-TEST-004:** Layout publish to player (API + WebSocket mock client)

**No headless browser tests (Playwright/Cypress) for MVP.**

---

## 🛡️ Security Implementation

### Authentication
- **Password:** bcrypt (10 rounds)
- **Refresh Token:** crypto.randomBytes(32), SHA-256 hash stored
- **Screen Token:** crypto.randomBytes(32), SHA-256 hash stored
- **Tenant API Key:** SHA-256 hash stored (optional for queue endpoint)
- **Temporary Token (password change):** JWT with claim `change_password: true`, expires 10 minutes

### Authorization
- **RBAC:** Permission check on every protected endpoint (guard decorator)
- **Tenant Isolation:** Global filter injects `tenant_id` from JWT, all queries filtered

### Input Validation
- **DTOs:** class-validator decorators on all request bodies
- **File Upload:** Whitelist MIME types, max size from settings
- **Widget Config:** JSON Schema validation against media_types.config_schema

### Output Sanitization
- **XSS:** DOMPurify in frontend for user-submitted text (layout name, running text)
- **SQL Injection:** Prisma parameterized queries (no raw SQL with concatenation)

### Headers
- **CORS:** Whitelist origins from env var (Vercel domain, player domain, localhost)
- **Helmet:** Security headers (X-Frame-Options, CSP, etc.)
- **Rate Limiting:** 100 req/min per IP (throttler guard)

---

## 📊 Data Flow Examples

### Example 1: Login Flow (REQ-AUTH-002)

```
1. User submits email + password → POST /api/v1/auth/login
2. AuthService:
   - Query user by email (filtered by tenant)
   - Verify password with bcrypt.compare()
   - If must_change_password = true:
     - Generate temporary JWT (claim: change_password: true, exp: 10 min)
     - Return 403 + temporary token
   - Else:
     - Generate access JWT (exp: 15 min)
     - Generate refresh token (crypto.randomBytes(32).toString('hex'))
     - Hash refresh token with SHA-256
     - Store hash in refresh_tokens table with expiry (7 days)
     - Load user roles and permissions from database
     - Return 200 + access token + refresh token + user info + permissions
3. Frontend stores tokens in localStorage/cookies
4. Frontend includes access token in Authorization header for subsequent requests
```

---

### Example 2: Layout Publish Flow (REQ-LAYOUT-006)

```
1. User clicks "Publish" in layout editor → POST /api/v1/layouts/:id/publish
2. LayoutService:
   - Verify user has layout:publish permission
   - Load layout with zones from database
   - Validate layout is in draft status
   - Snapshot zones to layout_snapshot JSON column:
     layout.layout_snapshot = JSON.stringify(zones)
   - Update layout.status = 'published'
   - Save to database
   - Emit WebSocket event 'layout:changed' to all screens with this layout:
     const screens = await prisma.screen.findMany({ where: { active_layout_id: layoutId } })
     screens.forEach(screen => {
       websocketGateway.server.to(`screen:${screen.id}`).emit('layout:changed', { layoutId, zones })
     })
   - Log action in audit_logs
   - Return 200 + updated layout
3. All connected players listening to room `screen:{screen_id}` receive event
4. Players reload layout and re-render zones
```

---

### Example 3: Queue Call Flow (REQ-QUEUE-002, Legacy Compatibility)

```
1. Operator clicks "Call" in operator panel → POST /api/signage/:clientId/queue/call
   Headers: X-API-Key: abc123 (optional)
   Body: { slotNumber: 1, loketName: "Loket A", currentNumber: "A001" }

2. QueueController:
   - Extract clientId from URL param
   - Query tenant by id = clientId (1:1 mapping)
   - If X-API-Key header present:
     - Hash API key with SHA-256
     - Compare with tenant.api_key_hash
     - If mismatch, return 401 Unauthorized
   - If no X-API-Key, allow (backwards compatibility)
   - Upsert queue_slots table:
     WHERE client_id = clientId AND slot_number = 1
     UPDATE current_number = "A001", loket_name = "Loket A", tenant_id = tenant.id
   - Emit WebSocket events to room `tenant:{tenant_id}`:
     a. New event: 'queue:call' with payload { slotNumber: 1, loketName: "Loket A", currentNumber: "A001", clientId }
     b. Legacy event: 'queue:{clientId}' with same payload
   - Return 200 { success: true }

3. Players (both old and new) listen to events:
   - Legacy player: on('queue:{clientId}', ...) → update display, trigger TTS
   - New player: on('queue:call', ...) → update queue widget, trigger TTS
4. Both players display updated queue number
```

---

## 🚀 Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         USERS                               │
└───────────┬─────────────────────────────────┬───────────────┘
            │                                 │
            ▼                                 ▼
┌───────────────────────┐         ┌───────────────────────────┐
│  Vercel (CMS Admin)   │         │   Vercel (Player)         │
│  - Next.js App        │         │   - React SPA (Vite)      │
│  - Static/SSR         │         │   - Static files          │
│  - HTTPS              │         │   - HTTPS                 │
└───────────┬───────────┘         └───────────┬───────────────┘
            │                                 │
            └────────────┬────────────────────┘
                         │ HTTPS + WSS
                         ▼
            ┌─────────────────────────────────┐
            │  Railway/Render (Backend)      │
            │  - NestJS API                   │
            │  - WebSocket (Socket.IO)        │
            │  - HTTPS + WSS                  │
            │  - PM2 or Docker                │
            └─────────┬────────────┬──────────┘
                      │            │
                      ▼            ▼
        ┌──────────────────┐  ┌──────────────────┐
        │  MySQL 8.0+      │  │  File Storage    │
        │  (Managed DB)    │  │  - Local or S3   │
        │  - Railway       │  │  - AWS S3        │
        │  - AWS RDS       │  │  - MinIO         │
        │  - DigitalOcean  │  │  - Cloudflare R2 │
        └──────────────────┘  └──────────────────┘
```

**Environment Variables:**
```bash
# Backend (.env)
DATABASE_URL="mysql://user:pass@host:3306/dbname"
JWT_SECRET="random-secret-32-chars"
JWT_REFRESH_SECRET="random-secret-32-chars"
SEED_ADMIN_EMAIL="admin@example.com"
SEED_ADMIN_PASSWORD="AdminPass123!"
STORAGE_TYPE="local" # or "s3"
STORAGE_LOCAL_PATH="./uploads"
S3_BUCKET="my-bucket"
S3_REGION="us-east-1"
S3_ACCESS_KEY="..."
S3_SECRET_KEY="..."
CORS_ORIGINS="https://cms.example.com,https://player.example.com,http://localhost:3000"
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=60000
PORT=3001

# Frontend CMS (.env.local)
NEXT_PUBLIC_API_URL="https://api.example.com/api/v1"
NEXT_PUBLIC_WS_URL="wss://api.example.com"

# Frontend Player (.env.local)
VITE_API_URL="https://api.example.com/api/v1"
VITE_WS_URL="wss://api.example.com"
```

---

## ❓ Open Questions for Stakeholder

### 1. **Layout Editor Complexity**
Current design assumes basic drag-drop editor using react-rnd. For MVP, should we:
- **Option A:** Simple editor with manual input for x, y, width, height (faster, 2-3 days)
- **Option B:** Visual drag-drop editor with live preview (more polished, 4-5 days)

**Recommendation:** Option A for MVP, upgrade to Option B post-MVP if needed.

---

### 2. **Storage Decision**
Should MVP use:
- **Option A:** Local file storage (simpler, no S3 setup, sufficient for <100 media files)
- **Option B:** S3-compatible from day 1 (more scalable, requires S3 credentials)

**Recommendation:** Option A for MVP (local), add S3 abstraction in code for easy migration.

---

### 3. **WebSocket Library**
Socket.IO vs Native WebSocket:
- **Socket.IO:** Easier (rooms, namespaces, reconnect), larger bundle size (~40kb)
- **Native WebSocket:** Lighter, requires manual reconnect logic

**Recommendation:** Socket.IO for MVP (faster development, proven in legacy system).

---

### 4. **Player Resolution Handling**
When screen resolution differs from layout resolution (e.g., layout 1920x1080, screen 1280x720):
- **Option A:** Scale zones proportionally (maintain aspect ratio, may have black bars)
- **Option B:** Stretch zones to fill screen (distortion possible)

**Recommendation:** Option A (scale with aspect ratio), document as known limitation.

---

### 5. **Seed Data for Testing**
Should seed script include test data beyond default tenant/admin?
- **Option A:** Minimal seed (1 tenant, 1 admin, 4 roles, 23 permissions, 5 media types)
- **Option B:** Rich seed (+ 2 test users, 3 media files, 2 layouts, 1 playlist, 1 screen)

**Recommendation:** Option A for production, Option B for dev environment (separate seed file).

---

### 6. **Soft Delete UI**
Soft-deleted users/media/layouts: should CMS show "Restore" button?
- **Option A:** Hidden entirely (Super Admin queries DB manually to restore)
- **Option B:** "Deleted" tab with restore button (adds 1-2 days development)

**Recommendation:** Option A for MVP (manual restore), Option B post-MVP.

---

### 7. **Audit Log Retention**
No automatic cleanup in MVP. Should we:
- **Option A:** Document manual cleanup query (e.g., `DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL 90 DAY`)
- **Option B:** Add cron job for automatic cleanup (requires deciding retention period)

**Recommendation:** Option A for MVP (manual), Option B post-MVP with configurable retention.

---

### 8. **Player Offline Behavior**
When player loses connection (network down):
- **Option A:** Show last known layout, display "Offline" badge (simple)
- **Option B:** Cache layout in localStorage, continue playing (requires Service Worker, deferred)

**Recommendation:** Option A for MVP (show offline badge), Option B post-MVP.

---

## ✅ Design Decisions (From Stakeholder Feedback)

### 1. **Layout Editor Complexity**
**Decision:** Visual drag-drop editor with react-rnd + properties panel for manual input (x, y, width, height).
- Drag and resize zones with react-rnd library
- Properties panel allows precise input of coordinates
- No undo/redo for MVP (can be added post-MVP with command pattern)
- Estimated: 4-5 days (Week 2)

---

### 2. **Storage Decision**
**Decision:** 
- **Development:** Local file storage (simpler setup, faster iteration)
- **Staging/Production:** S3-compatible (Cloudflare R2 or AWS S3) OR persistent volume
  - Railway/Render ephemeral disk unsuitable (files lost on restart)
- **Implementation:** Storage abstraction with `StorageService` interface from day 1

---

### 3. **WebSocket Library**
**Decision:** Socket.IO
- Easier implementation (rooms, namespaces, reconnect built-in)
- Proven in existing legacy system
- CORS configuration separate from HTTP CORS (configure in WebSocket gateway)
- Bundle size acceptable for player (~40kb gzipped)

---

### 4. **Player Resolution Handling**
**Decision:** Scale zones proportionally with letterbox (maintain aspect ratio)
- Calculate scale factor: `Math.min(screenWidth/layoutWidth, screenHeight/layoutHeight)`
- Black bars appear if aspect ratio differs (documented limitation)
- Alternative (stretch to fill) causes distortion, rejected

---

### 5. **Seed Data for Testing**
**Decision:** 
- **Production seed (minimal):** 1 tenant, 1 admin (from env), 4 roles, 23 permissions, 5 media types
- **Dev seed (rich):** Additional 2 test users, 3 media files, 2 layouts (1 template), 1 playlist, 1 screen
  - Separate seed file: `prisma/seeds/dev.seed.ts` (run with flag `RUN_DEV_SEED=true`)

---

### 6. **Soft Delete UI**
**Decision:** No restore button for MVP
- Soft-deleted users/media/layouts hidden entirely in CMS
- Super Admin can restore manually via database query if needed
- Restore UI can be added post-MVP (adds 1-2 days)

---

### 7. **Audit Log Retention**
**Decision:** Manual cleanup for MVP
- Document cleanup query in README: `DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL 90 DAY`
- Automated cron job with configurable retention deferred to post-MVP

---

### 8. **Player Offline Behavior**
**Decision:** Show last known layout with "Offline" badge
- Player displays `layout_snapshot` from last successful load
- Offline badge appears when WebSocket disconnects
- Service Worker cache (for offline playback) deferred to post-MVP

---

**END OF DESIGN DOCUMENT**

**Status:** ⏸️ PENDING APPROVAL  
**Next Step:** Stakeholder reviews design.md → Approval → Create tasks.md (03-tasks.md)
