# Design Document — S7S Digital Signage CMS + Player (Commercial SaaS)

**Versi:** 2.0  
**Tanggal:** 2026-12-08  
**Status:** Menunggu Persetujuan (Tahap 0)  

---

## 1. Keputusan Arsitektur & Alasan Teknis

### 1.1 Pilihan ORM: Prisma ORM (vs TypeORM)
**Keputusan:** **Prisma ORM** (`@prisma/client` + `prisma`).  
**Alasan:**
1. Codebase backend saat ini sudah menggunakan `PrismaService` beserta ekstensi `$extends` soft-delete (`backend/src/prisma/prisma.service.ts`) dan `schema.prisma` berbasis MySQL.
2. Prisma menghasilkan TypeScript types langsung dari skema deklaratif sehingga query multi-tenant, relasi kompleks (RBAC, Layout-Zone-Playlist, Campaign-Schedule-ProofOfPlay), serta migrasi SQL (`prisma migrate`) lebih aman terhadap bug runtime dibanding decorator entity TypeORM.
3. Semua perubahan skema wajib melalui file migrasi Prisma yang terdokumentasi di `backend/prisma/migrations/` dengan `provider = "mysql"` (menggantikan sisa file `sqlite` lama).

### 1.2 Arsitektur Monorepo & Deployment
```
s7s-signage-system/
├── backend/              # NestJS REST API + Socket.IO WebSocket (Docker-ready VPS/Railway/Fly)
├── frontend-admin/       # Next.js App Router CMS + Operator Antrian (Deploy ke Vercel)
├── web-player/           # Aplikasi Player terpisah (Vite React + PWA/SW + IndexedDB, Deploy ke Vercel/Static)
├── docker-compose.yml    # Backend + MySQL 8 + phpMyAdmin/Adminer (opsional) untuk dev & VPS deploy
├── .env.example          # Template root env (plus .env.example di tiap app)
└── docs/                 # Panduan deploy, kiosk mode, dan user guide per role
```

> **Catatan Opsi Arsitektur Frontend Player (untuk konfirmasi user):**
> - **Opsi A (Direkomendasikan):** Pertahankan `web-player/` sebagai aplikasi web terpisah di dalam monorepo (di-deploy sebagai project Vercel/domain terpisah seperti `player.domain.com` atau diserve terpisah). Kelebihan: bundle Player super ringan tanpa dependency CMS editor/tabel laporan, Service Worker & IndexedDB terisolasi khusus scope Player, serta sesuai dengan struktur repo yang sudah memiliki `frontend-admin/` dan `web-player/`.
> - **Opsi B:** Menggabungkan Player ke route `/player` di dalam `frontend-admin/` (Next.js App Router) sehingga hanya ada 1 deployment Vercel.

### 1.3 Integrasi Sistem Antrian Existing
- `QueueModule` (`POST /api/signage/:clientId/queue/call`) dan halaman `/operator` tetap dipertahankan dan ditingkatkan agar mendukung **multi-tenant** (mapping `clientId` / `tenantId` dari user login operator atau API key tenant) tanpa mengubah alur kerja operator yang sudah berjalan.
- `SignageGateway` tetap memancarkan event legacy (`queue:{clientId}`) sekaligus event modern (`queue:call` ke room `tenant:{tenantId}` dan `screen:{screenId}`) sehingga widget `queue_widget` pada Player baru langsung menerima panggilan antrian realtime + TTS.

### 1.4 Prinsip Zero Hard-Coding & Full i18n
- **Konfigurasi Dinamis (`settings` table + `.env`):** Interval heartbeat, threshold warning/offline, batas upload per tipe file, timezone default, dan mata uang/format disimpan di tabel `settings` (per tenant dengan fallback global/env).
- **Widget & Media Registry (`media_types` table + Registry Pattern):** Backend menyimpan metadata & `configSchema` (JSON Schema) untuk setiap tipe widget/media; CMS menghasilkan form konfigurasi widget secara dinamis atau terstruktur dari schema/metadata tersebut; Player me-render widget melalui `WidgetRegistry` map.
- **i18n:**
  - Frontend CMS & Player menggunakan kamus JSON (`locales/id.json`, `locales/en.json`) dengan hook `useI18n()` dan konteks bahasa (default `id`, pilihan disimpan di `localStorage` & profil/tenant setting).
  - Backend mengembalikan kode pesan terstruktur (`messageKey` + `message` default terlokalisasi via header `Accept-Language`).

---

## 2. Entity Relationship Diagram (ERD) — MySQL 8.0+

Seluruh entitas bisnis utama memiliki `tenant_id` untuk isolasi multi-tenant SaaS.

```mermaid
erDiagram
    tenants ||--o{ users : has
    tenants ||--o{ roles : has
    tenants ||--o{ audit_logs : has
    tenants ||--o{ settings : has
    tenants ||--o{ media_folders : has
    tenants ||--o{ media_tags : has
    tenants ||--o{ media_assets : has
    tenants ||--o{ layouts : has
    tenants ||--o{ playlists : has
    tenants ||--o{ screens : has
    tenants ||--o{ screen_pairing_codes : has
    tenants ||--o{ advertisers : has
    tenants ||--o{ campaigns : has
    tenants ||--o{ proof_of_plays : has
    tenants ||--o{ alert_rules : has
    tenants ||--o{ alert_logs : has
    tenants ||--o{ queue_slots : has

    users ||--o{ user_roles : assigned
    roles ||--o{ user_roles : has
    roles ||--o{ role_permissions : has
    permissions ||--o{ role_permissions : granted
    users ||--o{ refresh_tokens : owns

    media_folders ||--o{ media_folders : parent_of
    media_folders ||--o{ media_assets : contains
    media_assets ||--o{ media_asset_tags : tagged
    media_tags ||--o{ media_asset_tags : used_in

    layouts ||--o{ layout_zones : contains
    layouts ||--o{ screens : default_layout
    playlists ||--o{ layout_zones : bound_to
    playlists ||--o{ playlist_items : contains
    media_assets ||--o{ playlist_items : played_in
    media_types ||--o{ layout_zones : widget_type

    screens ||--o{ screen_commands : receives
    screens ||--o{ screen_heartbeats : logs
    screens ||--o{ proof_of_plays : records

    advertisers ||--o{ campaigns : sponsors
    campaigns ||--o{ campaign_schedules : runs_on
    campaigns ||--o{ campaign_targets : targets
    campaigns ||--o{ proof_of_plays : tracked_in
    alert_rules ||--o{ alert_logs : triggers
```

### Ringkasan Perubahan & Penambahan Tabel pada `schema.prisma`

| Tabel | Perubahan / Status | Kolom Kunci & Index |
| :--- | :--- | :--- |
| `tenants` | Update | `id`, `name`, `slug` (unique), `isActive`, `apiKeyHash`, `defaultLocale`, `timezone` |
| `users` | Update | Tambah `isActive` (`Boolean @default(true)`), `locale` (`VarChar(10)`). Index `(tenantId, isActive, deletedAt)` |
| `roles`, `permissions`, `user_roles`, `role_permissions`, `refresh_tokens` | Sudah ada (pertahankan & sesuaikan seed) | Unique `(name, tenantId)` pada `roles` |
| `audit_logs` | Update | Tambah `entityName` / `summary`, index `(tenantId, createdAt)`, `(tenantId, action)`, `(tenantId, userId)` |
| `settings` | Update | Ubah unique dari `key` global menjadi `@@unique([scope, tenantId, key])` agar setiap tenant dapat meng-override setting tanpa bentrok! |
| `media_folders` | Baru (Fase 3) | `id`, `tenantId`, `name`, `parentId` (nullable self-relation) |
| `media_tags`, `media_asset_tags` | Baru (Fase 3) | `id`, `tenantId`, `name`, join table `(mediaAssetId, tagId)` |
| `media_assets` | Update (Fase 3) | Tambah `folderId`, `thumbnailKey`, `width`, `height`, `pageCount` (untuk PDF), `checksum` (SHA-256 untuk offline cache validation), `storageDriver`, `metadata` (JSON), `approvalStatus` (`approved`/`pending`/`rejected`) |
| `media_types` | Update (Fase 3) | Tambah `category` (`media`/`widget`), `displayNameKey`, `icon`, `defaultConfig`, `isActive` — mendukung 11 tipe bawaan |
| `layouts` | Update (Fase 2) | `id`, `tenantId`, `name`, `description`, `resolutionWidth`, `resolutionHeight`, `orientation`, `backgroundColor`, `backgroundMediaId`, `status`, `isTemplate`, `layoutSnapshot` (JSON), `version` (Int increment tiap publish) |
| `layout_zones` | Update (Fase 2) | Ubah `x, y, width, height` menjadi `Float` (persentase `0..100` agar responsif di semua resolusi!), tambah `shape` (`rect`/`rounded`/`circle`), `borderRadius`, `rotation`, `contentMode` (`playlist`/`widget`), `playlistId`, `widgetType`, `widgetConfig` |
| `playlists` | Update (Fase 3) | Tambah `description`, `loopMode` (`loop`/`once`/`shuffle`), `defaultTransition` (`none`/`fade`/`slide`), `approvalStatus`, `approvedBy`, `approvedAt` |
| `playlist_items` | Update (Fase 3) | Tambah `itemType` (`media`/`widget`), `mediaAssetId` (nullable), `widgetType`, `widgetConfig`, `transition`, `scheduleRules` (JSON: `daysOfWeek[]`, `startTime`, `endTime`, `startDate`, `endDate`), `isActive` |
| `screens` | Update (Fase 2 & 5) | Tambah `code`, `groupName`, `location`, `status` (`online`/`warning`/`offline`), `activeLayoutId`, `lastSeen`, `lastHeartbeatError`, `latestScreenshotUrl`, `uptimeStartedAt`, `playerVersion`, `actualWidth`, `actualHeight`, `config` (JSON), `isActive` |
| `screen_pairing_codes` | Update (Fase 2) | Tambah `screenName`, `groupName`, `location`, `usedAt`, `screenId` |
| `advertisers` | Baru (Fase 4) | `id`, `tenantId`, `name`, `company`, `email`, `phone`, `notes`, `isActive`, `deletedAt` |
| `campaigns` | Baru (Fase 4) | `id`, `tenantId`, `advertiserId`, `name`, `status` (`draft`/`pending_approval`/`approved`/`active`/`paused`/`completed`/`rejected`), `priority` (`1..100`), `frequencyType` (`per_hour`/`per_loop`), `frequencyValue` (Int), `durationSec` (Int), `contractValue` (`Decimal(14,2)`), `currency` (`VarChar(10)`), `mediaAssetId` / `playlistId`, `approvedBy`, `approvedAt`, `rejectionReason` |
| `campaign_schedules` | Baru (Fase 4) | `id`, `campaignId`, `startDate`, `endDate`, `daysOfWeek` (JSON `[1..7]`), `timeWindows` (JSON `[{start: "08:00", end: "10:00"}, ...]`) |
| `campaign_targets` | Baru (Fase 4) | `id`, `campaignId`, `targetType` (`screen`/`screen_group`/`layout_zone`), `screenId`, `groupName`, `layoutId`, `zoneId` |
| `proof_of_plays` | Baru (Fase 4) | `id`, `tenantId`, `screenId`, `campaignId` (nullable), `mediaAssetId` (nullable), `zoneId`, `layoutId`, `startedAt`, `endedAt`, `durationSec`, `status` (`completed`/`interrupted`/`failed`), index `(tenantId, startedAt)`, `(campaignId, startedAt)`, `(screenId, startedAt)` |
| `screen_commands` | Baru (Fase 5) | `id`, `tenantId`, `screenId`, `command` (`refresh`/`restart`/`switch_layout`/`capture_screenshot`), `payload` (JSON), `status` (`pending`/`delivered`/`acked`/`failed`), `issuedBy`, `createdAt`, `ackedAt` |
| `alert_rules` & `alert_logs` | Baru (Fase 5) | Konfigurasi `offlineThresholdMin`, `channels` (`email`/`webhook`), `recipients` (JSON), `webhookUrl`, `isActive`, serta log pengiriman agar tidak spam |
| `queue_slots` | Pertahankan | Tetap kompatibel dengan `clientId`, ditambah index `(tenantId, slotNumber)` |

---

## 3. Arsitektur Sistem & Alur Realtime

```mermaid
flowchart LR
    CMS["CMS Admin (Next.js App Router)"] -->|REST + JWT| API["NestJS API"]
    OP["Operator Antrian (/operator)"] -->|REST Queue Call| API
    CMS <-->|Socket.IO /monitoring| API
    Player["Web Player (PWA / Kiosk)"] <-->|Socket.IO /player (Device JWT)| API
    Player -->|REST Manifest + Heartbeat + PoP| API
    Player <-->|Cache Media & Manifest| SW["Service Worker + IndexedDB"]
    API -->|Prisma ORM| MySQL[("MySQL 8.0+")]
    API -->|Upload / Stream| Storage["Storage Adapter (Local / S3)"]
    API -->|Offline Alert| Notifier["SMTP / Webhook Notifier"]
```

### Alur Realtime (Socket.IO / SSE)
1. **Player Connect (`/ws` atau root namespace dengan query `token=<screenJWT>`):**
   - Server memverifikasi `screenToken` (`type: 'screen'`), memasukkan socket ke room `tenant:{tenantId}`, `screen:{screenId}`, dan `group:{tenantId}:{groupName}`.
   - Server menandai status `screen` menjadi `online`, mencatat `uptimeStartedAt` jika sebelumnya offline, dan memancarkan `screen:status` ke room `monitoring:{tenantId}`.
2. **CMS Monitoring Connect (query `token=<userJWT>` dengan permission `screen:read`):**
   - Server memvalidasi JWT user dan memasukkannya ke room `monitoring:{tenantId}`.
   - Menerima event realtime: `screen:status`, `screen:heartbeat`, `screen:screenshot`, `screen:command_ack`, `alert:triggered`.
3. **Manifest Update Push:**
   - Saat layout di-publish, playlist di-update, atau campaign diaktifkan/diubah, backend menginkremen `version` layout/manifest dan memancarkan `manifest:update` ke semua `screen:{screenId}` yang terdampak.
   - Player mengambil `GET /api/v1/player/manifest`, membandingkan `manifestVersion` / `etag`, melakukan preload aset baru ke IndexedDB, lalu melakukan hot-swap layout/playlist tanpa kedip layar.
   - Polling fallback berjalan tiap `manifestPollIntervalSec` (dari settings) bila WebSocket sedang terputus.
4. **Remote Commands:**
   - Admin mengirim `POST /api/v1/screens/:id/commands` (`refresh`, `restart`, `switch_layout`, `capture_screenshot`).
   - Backend mencatat ke `screen_commands` dan mengirim event `screen:command` via WebSocket ke `screen:{screenId}` (dan menyertakan `pendingCommands` pada response heartbeat sebagai fallback).
   - Player mengeksekusi perintah dan mengirim ACK ke `POST /api/v1/player/commands/:commandId/ack`.
5. **Queue Call Realtime:**
   - Operator memanggil `POST /api/signage/:clientId/queue/call` (atau `/api/v1/queue/call`).
   - Backend update `queue_slots` dan memancarkan `queue:call` ke room `tenant:{tenantId}` serta event legacy `queue:{clientId}`.
   - Zone bertipe `queue_widget` pada Player otomatis memperbarui nomor loket, memicu animasi highlight, dan membunyikan TTS sesuai konfigurasi widget.

---

## 4. Daftar Endpoint REST API (`/api/v1/...`)

### 4.1 Auth, Users, Roles & Audit (Fase 1)
- `POST /api/v1/auth/login` — Login (rate limited), support `mustChangePassword` temp token
- `POST /api/v1/auth/refresh` — Rotasi refresh token (rate limited)
- `POST /api/v1/auth/logout` & `POST /api/v1/auth/logout-all` — Revoke token
- `GET /api/v1/users/me` & `PUT /api/v1/users/me/password` — Profil & ganti password mandiri
- `GET/POST/PUT/DELETE /api/v1/users`, `PATCH /api/v1/users/:id/status` (aktif/nonaktif), `POST /api/v1/users/:id/reset-password`
- `GET/POST/PUT/DELETE /api/v1/roles`, `GET /api/v1/roles/permissions`
- `GET /api/v1/audit-logs` — Paginated, filter by `action`, `resourceType`, `userId`, `dateFrom`, `dateTo`
- `GET/PUT /api/v1/settings` — Pengaturan dinamis per tenant

### 4.2 Layouts, Zones & Screens (Fase 2)
- `GET/POST/PUT/DELETE /api/v1/layouts` — CRUD Layout (filter template/status/search)
- `POST /api/v1/layouts/:id/clone` — Clone template atau layout menjadi layout baru
- `POST /api/v1/layouts/:id/publish` — Validasi zona, buat snapshot & naikkan versi, push ke layar terkait
- `PUT /api/v1/layouts/:id/zones` — Simpan array zona (persen `x, y, width, height`, `zIndex`, `shape`, `playlistId` / `widgetType` + `widgetConfig`)
- `GET/POST/PUT/DELETE /api/v1/screens` — CRUD Layar, assign layout, group, location
- `POST /api/v1/screens/pairing-codes` — Generate 6-digit pairing code (berlaku X menit)
- `POST /api/v1/player/pair` *(Public, rate limited)* — Player menukar kode 6-digit + metadata hardware dengan `screenToken` + `screenId`

### 4.3 Media Library, Widget Registry & Playlists (Fase 3)
- `GET /api/v1/media-types` — Daftar plugin tipe media & widget beserta JSON `configSchema` dan `defaultConfig`
- `GET/POST/PUT/DELETE /api/v1/media/folders` & `/api/v1/media/tags`
- `GET/POST/PUT/DELETE /api/v1/media` — Upload multipart (validasi tipe/size, generate thumbnail, checksum SHA-256, simpan via `StorageAdapter`), filter folder/tag/type/search
- `GET /api/v1/media/:id/file` & `/api/v1/media/:id/thumbnail` — Stream/redirect aset terautentikasi atau signed URL
- `GET /api/v1/widgets/rss?url=...` *(cached backend)* & `GET /api/v1/widgets/weather?location=...` *(cached backend)*
- `GET/POST/PUT/DELETE /api/v1/playlists`, `PUT /api/v1/playlists/:id/items`, `PATCH /api/v1/playlists/:id/approval`

### 4.4 Advertising, Scheduler, Proof-of-Play & Reports (Fase 4)
- `GET/POST/PUT/DELETE /api/v1/advertisers`
- `GET/POST/PUT/DELETE /api/v1/campaigns`, `PATCH /api/v1/campaigns/:id/approval`, `PATCH /api/v1/campaigns/:id/status`
- `POST /api/v1/campaigns/check-conflicts` — Cek bentrok jadwal sebelum simpan/aktivasi
- `GET /api/v1/schedules/calendar` — Data tampilan tabel & kalender per layout/zone/rentang tanggal
- `POST /api/v1/player/proof-of-play/batch` *(Screen JWT)* — Player mengirim batch log penayangan iklan
- `GET /api/v1/reports/campaigns` — Ringkasan & detail Proof of Play (filter campaign, advertiser, screen, tanggal)
- `GET /api/v1/reports/campaigns/export?format=csv|pdf` — Export laporan bukti tayang CSV/PDF

### 4.5 Monitoring & Alerting (Fase 5)
- `GET /api/v1/monitoring/summary` — Jumlah layar Online/Warning/Offline, iklan aktif tayang, media gagal
- `GET /api/v1/monitoring/screens` & `GET /api/v1/monitoring/screens/:id` — Status & metrik layar realtime
- `POST /api/v1/screens/:id/commands` — Kirim remote command (`refresh`, `restart`, `switch_layout`, `capture_screenshot`)
- `GET/POST/PUT/DELETE /api/v1/alerts/rules` & `GET /api/v1/alerts/logs` — Aturan & riwayat notifikasi offline (Email/Webhook)

### 4.6 Player & Queue Endpoints (Fase 6 & Integrasi)
- `GET /api/v1/player/manifest` *(Screen JWT)* — Manifest terkompilasi (layout + zones + playlists + active ad campaigns + settings + queue config)
- `POST /api/v1/player/heartbeat` *(Screen JWT)* — Kirim status, resolusi, versi, uptime, error per zona, screenshot opsional; menerima `manifestVersion` & `pendingCommands`
- `POST /api/v1/player/commands/:id/ack` *(Screen JWT)* — Konfirmasi eksekusi perintah jarak jauh
- `POST /api/signage/:clientId/queue/call` & `GET /api/v1/queue/slots` — Pemanggilan & pembacaan slot antrian realtime

---

## 5. Algoritma Penjadwalan Iklan, Deteksi Bentrok & Manifest Builder

1. **Deteksi Bentrok Jadwal:**
   - Dua jadwal kampanye bentrok apabila memenuhi **semua** kondisi:
     - Status keduanya `approved` atau `active`.
     - Target memiliki irisan (`screenId`, `groupName`, atau `layoutId + zoneId` yang sama).
     - Rentang `startDate..endDate` beririsan.
     - Setidaknya satu hari dalam `daysOfWeek` sama.
     - Rentang jam `timeWindows` beririsan (`startA < endB && startB < endA`).
     - Total durasi/frekuensi iklan pada slot jendela tersebut melebihi kapasitas waktu slot atau terdapat kampanye berprioritas sama yang bersifat eksklusif.
   - Endpoint mengembalikan daftar detail konflik (kampanye bertabrakan, tanggal, jam, target) sehingga user dapat menyesuaikan jam, prioritas, atau target sebelum menyimpan.
2. **Kompilasi Manifest (`ManifestBuilderService`):**
   - Mengambil `activeLayout` (atau layout hasil jadwal) beserta seluruh `zones`.
   - Untuk setiap zona bertipe `playlist`, menyertakan item playlist beserta aturan `scheduleRules`.
   - Untuk setiap zona yang menjadi target kampanye iklan aktif/terjadwal ke depan (mis. horizon 24 jam–7 hari), menyertakan blok `adSlots` berisi `campaignId`, `priority`, `frequencyType`, `frequencyValue`, `durationSec`, `timeWindows`, `daysOfWeek`, `startDate`, `endDate`, dan `mediaAsset`.
   - Menghasilkan `manifestVersion` (hash SHA-256 isi manifest). Player mengeksekusi penjadwalan sisi klien secara deterministik (mengevaluasi jam lokal/timezone tenant, menyisipkan iklan sesuai frekuensi & prioritas) sehingga tetap akurat meski koneksi internet terputus.

---

## 6. Desain Player Offline-First & Plugin Widget (Fase 6)

- **Boot & Pairing:**
  - Cek `screenToken` di `localStorage`/IndexedDB. Jika belum ada, tampilkan layar pairing input kode 6 digit (`POST /api/v1/player/pair`).
  - Jika sudah ada, langsung jalankan auto-play dari manifest cache (jika offline) sambil menyinkronkan manifest terbaru dari server.
- **Fullscreen, Kursor & Wake Lock:**
  - Meminta `document.documentElement.requestFullscreen()` saat start; jika browser menolak tanpa gesture, tampilkan overlay non-intrusif `"Klik di mana saja untuk masuk mode layar penuh"` pada interaksi pertama.
  - Menyembunyikan kursor (`cursor: none`) setelah 3 detik tanpa gerakan mouse saat mode playback aktif.
  - Menggunakan `navigator.wakeLock.request('screen')` dengan re-acquire otomatis pada event `visibilitychange`.
- **Service Worker & IndexedDB:**
  - Store `manifest` (manifest aktif + versi), `media_blobs` (cache file gambar, video, PDF berdasarkan `mediaAssetId + checksum`), `pop_queue` (antrian Proof-of-Play), `heartbeat_errors`.
  - Preloader mengunduh seluruh aset manifest di background dengan antrian konkuen terbatas agar tidak membebani CPU perangkat signage (STB/Android TV/Mini PC).
- **Per-Zone Isolation & Watchdog:**
  - Setiap zona dibungkus `ZoneErrorBoundary` (React Error Boundary) + timeout watchdog. Error di satu zona melaporkan `zoneError` via heartbeat tanpa mematikan zona lain.
  - Plugin `WidgetRegistry` memetakan `type` (`image`, `video`, `pdf`, `web`, `running_text`, `datetime`, `rss`, `html_text`, `weather`, `countdown`, `queue_widget`) ke komponen renderer modular.
  - Untuk tipe `web`, Player memantau kegagalan load iframe/timeout dan menampilkan fallback informatif jika situs target memblokir embedding via `X-Frame-Options` / `frame-ancestors`.
