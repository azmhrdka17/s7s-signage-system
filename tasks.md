# Task Checklist — S7S Digital Signage CMS + Player (Commercial SaaS)

**Versi:** 2.0  
**Tanggal:** 2026-12-08  
**Status:** Menunggu Persetujuan (Tahap 0)  

> Setiap fase dikerjakan berurutan. Di akhir setiap fase: jalankan `lint`, `build`, dan `test`, lalu laporkan ringkasan perubahan & cara mencoba sebelum lanjut ke fase berikutnya.

---

## Tahap 0 — Analisis & Perencanaan (Saat Ini)
- [x] Membaca seluruh codebase existing (`backend/`, `frontend-admin/`, `web-player/`, `specs/`).
- [x] Membuat dokumen `requirements.md`, `design.md`, dan `tasks.md`.
- [ ] Review & persetujuan user atas perencanaan serta pilihan arsitektur.

---

## Fase 1 — Auth, Role, dan Permission (RBAC) + Fondasi SaaS
### Backend & Database
- [ ] Bersihkan `backend/prisma/migrations/` lama (provider `sqlite`), update `schema.prisma` untuk seluruh model Fase 1 (tambah `isActive` & `locale` pada `User`, `slug` & `isActive` & `defaultLocale` & `timezone` pada `Tenant`, perbaiki `Setting` unique constraint `@@unique([scope, tenantId, key])`, tambah index `AuditLog`), lalu buat baseline MySQL migration via `prisma migrate`.
- [ ] Perbarui `backend/prisma/seed.ts`: seed 4 role wajib (**Editor**, **Pemantau**, **SPV**, **Super Admin**) sesuai matriks hak akses baru, granular permissions, default tenant, default settings, dan akun admin awal dari env.
- [ ] Tambahkan `helmet`, global `ValidationPipe`, CORS berbasis `CORS_ORIGINS` env, `@nestjs/throttler` (rate limiting login/refresh/pair), serta Swagger/OpenAPI (`/api/docs`) di `main.ts` & `app.module.ts`.
- [ ] Lengkapi `AuthService` & `UserService`: tolak user nonaktif (`isActive = false`) saat login/refresh/JWT validate, endpoint `PATCH /api/v1/users/:id/status`, `POST /api/v1/users/:id/reset-password`, `POST /api/v1/auth/logout-all`, serta catat seluruh mutasi Auth/User/Role/Settings ke `AuditLog`.
- [ ] Tambahkan `AuditController` (`GET /api/v1/audit-logs` dengan pagination & filter) dan `PUT /api/v1/settings` untuk pengaturan dinamis per tenant.
- [ ] Sediakan `.env.example` lengkap di root, `backend/`, `frontend-admin/`, dan `web-player/`.
- [ ] Buat unit test untuk `RbacGuard`, `AuthService`, dan `UserService`.

### Frontend CMS (`frontend-admin/`)
- [ ] Bangun sistem i18n (`id.json` default + `en.json` + switcher bahasa & `useI18n` context) tanpa teks UI hard-coded.
- [ ] Bangun Auth context (JWT access + auto refresh token + logout + redirect login + must-change-password modal).
- [ ] Bangun layout shell CMS responsif dengan **sidebar dinamis berdasarkan permission** (menu disembunyikan bila user tidak punya izin).
- [ ] Bangun halaman `/login`, `/cms` (ringkasan), `/cms/users` (CRUD, aktif/nonaktif, reset password), `/cms/roles` (CRUD + matriks permission dinamis), `/cms/audit-logs` (tabel paginated + filter), dan `/cms/settings`.
- [ ] Verifikasi Fase 1: jalankan `lint`, `build`, dan `test`.

---

## Fase 2 — Layout Multi-Layar dan Layout Dinamis
### Backend & Database
- [ ] Migration MySQL untuk penyempurnaan `layouts`, `layout_zones` (koordinat persen `Float`, `zIndex`, `shape`, `borderRadius`, `contentMode`, `playlistId`, `widgetType`, `widgetConfig`), `screens` (`code`, `groupName`, `location`, `activeLayoutId`), dan `screen_pairing_codes`.
- [ ] Seed template layout bawaan (Full Screen, Split 2 Kolom, L-Shape, Header + Body + Ticker, Grid 2x2, Portrait Kiosk) agar bisa di-clone.
- [ ] Implementasi `LayoutModule` (CRUD, clone template, simpan zona, validasi overlap/batas persen 0–100, publish snapshot + versi + push WebSocket).
- [ ] Implementasi `ScreenModule` (CRUD layar, grup & lokasi, assign layout, generate kode pairing 6 digit berbatas waktu, endpoint public rate-limited `POST /api/v1/player/pair`).

### Frontend CMS (`frontend-admin/`)
- [ ] Bangun halaman `/cms/layouts` (daftar layout & template, filter orientasi/status, tombol clone template & simpan sebagai template).
- [ ] Bangun **Visual Layout Editor** (`/cms/layouts/[id]/editor`): canvas skalabel multi-resolusi (landscape/portrait), drag & drop + resize zona berbasis persen (`%`), snap-to-grid, layer ordering (`z-index`), properti zona (background, opacity, border, shape, mode Playlist/Widget), dan preview skala.
- [ ] Bangun halaman `/cms/screens` (daftar layar, tambah/generate kode pairing 6 digit, edit nama/grup/lokasi/layout aktif).
- [ ] Verifikasi Fase 2: jalankan `lint`, `build`, dan `test`.

---

## Fase 3 — Media dan Widget (Plugin/Registry System)
### Backend & Database
- [ ] Migration MySQL untuk `media_folders`, `media_tags`, `media_asset_tags`, pembaruan `media_assets` (folder, thumbnail, checksum, pageCount, storageDriver, metadata, approvalStatus), `media_types` (11 tipe plugin + `configSchema`), dan pembaruan `playlists` / `playlist_items` (transisi, loop, `scheduleRules`).
- [ ] Implementasi `StorageAdapter` (`LocalStorageAdapter` & `S3StorageAdapter` dipilih via `STORAGE_DRIVER` env).
- [ ] Implementasi `MediaModule` lengkap: upload multipart dengan validasi ekstensi/MIME/ukuran dari env, generate thumbnail gambar (`sharp`) & metadata halaman PDF, folder & tag CRUD, pencarian & pagination.
- [ ] Implementasi `MediaTypeRegistry` (11 tipe: `image`, `video`, `pdf`, `web`, `running_text`, `datetime`, `rss`, `html_text`, `weather`, `countdown`, `queue_widget`), validasi `widgetConfig` terhadap `configSchema`, sanitasi `html_text` (`sanitize-html`), dan endpoint cached backend `GET /api/v1/widgets/rss` & `GET /api/v1/widgets/weather`.
- [ ] Implementasi `PlaylistModule`: CRUD playlist, urutan & durasi item, transisi, loop, aturan hari/jam (`scheduleRules`), dan approval status.
- [ ] Integrasikan `QueueModule` agar dapat dibaca sebagai sumber data realtime `queue_widget` per tenant.

### Frontend CMS (`frontend-admin/`)
- [ ] Bangun halaman `/cms/media` (folder tree, tag filter, pencarian, drag-drop upload, preview gambar/video/PDF, detail metadata).
- [ ] Bangun halaman `/cms/playlists` & `/cms/playlists/[id]` (atur urutan, durasi, transisi, loop, aturan jadwal hari/jam per item, tombol approve untuk SPV/Admin).
- [ ] Integrasikan konfigurasi widget dinamis berbasis `media_types` registry ke dalam Layout Editor & Playlist Editor.
- [ ] Verifikasi Fase 3: jalankan `lint`, `build`, dan `test`.

---

## Fase 4 — Iklan Berbayar dan Penjadwalan
### Backend & Database
- [ ] Migration MySQL untuk `advertisers`, `campaigns`, `campaign_schedules`, `campaign_targets`, dan `proof_of_plays` (dengan index optimal untuk query laporan).
- [ ] Implementasi `AdvertiserModule` (CRUD pengiklan/klien).
- [ ] Implementasi `CampaignModule` & `SchedulerService`:
  - CRUD campaign (periode, multi time-window, hari tayang, prioritas, frekuensi per jam/loop, durasi, target screen/group/layout-zone, tarif/kontrak, status).
  - Workflow approval (`pending_approval` → `approved` / `rejected` oleh SPV/Admin).
  - Algoritma **deteksi bentrok jadwal** (`POST /api/v1/campaigns/check-conflicts` & validasi saat aktivasi).
  - Endpoint kalender/tabel jadwal (`GET /api/v1/schedules/calendar`).
- [ ] Implementasi `ManifestBuilderService` (`GET /api/v1/player/manifest`) yang mengompilasi layout + zona + playlist + kampanye iklan terjadwal + pengaturan tenant menjadi manifest terversi.
- [ ] Implementasi `ProofOfPlayModule` (`POST /api/v1/player/proof-of-play/batch`) dan `ReportModule` (`GET /api/v1/reports/campaigns` + export **CSV** dan **PDF** siap cetak).
- [ ] Buat unit test untuk logika deteksi bentrok jadwal & `ManifestBuilderService`.

### Frontend CMS (`frontend-admin/`)
- [ ] Bangun halaman `/cms/advertisers` (CRUD klien pengiklan).
- [ ] Bangun halaman `/cms/campaigns` & `/cms/campaigns/[id]` (form campaign + jendela jam + target + indikator bentrok + aksi approval SPV).
- [ ] Bangun halaman `/cms/schedules` dengan **view Tabel** dan **view Kalender** per layout/zone beserta highlight konflik.
- [ ] Bangun halaman `/cms/reports` (filter advertiser/campaign/screen/tanggal, grafik ringkas/tabel bukti tayang, tombol Export CSV & Export PDF).
- [ ] Verifikasi Fase 4: jalankan `lint`, `build`, dan `test`.

---

## Fase 5 — Dashboard Monitoring & Alerting
### Backend & Database
- [ ] Migration MySQL untuk `screen_commands`, `alert_rules`, `alert_logs`, serta kolom monitoring pada `screens` (`lastSeen`, `uptimeStartedAt`, `lastHeartbeatError`, `latestScreenshotUrl`, `actualWidth`, `actualHeight`, `playerVersion`).
- [ ] Implementasi `MonitoringModule`: heartbeat endpoint (`POST /api/v1/player/heartbeat`), ACK command (`POST /api/v1/player/commands/:id/ack`), ringkasan & detail layar, kalkulasi status **Online / Warning / Offline** berdasarkan interval konfigurasi.
- [ ] Perbarui `SignageGateway`: room `monitoring:{tenantId}`, emit realtime `screen:status`, `screen:heartbeat`, `screen:command`, `screen:command_ack`, `screen:screenshot`, `manifest:update`.
- [ ] Implementasi `AlertService` (cron/interval checker untuk layar offline > X menit, kirim Email SMTP via `nodemailer` dan/atau Webhook HTTP POST, catat `alert_logs` dengan cooldown anti-spam).

### Frontend CMS (`frontend-admin/`)
- [ ] Bangun halaman `/cms/monitoring` (ringkasan Online/Warning/Offline, iklan sedang tayang, konten gagal, daftar layar realtime via WebSocket/SSE, panel detail layar & screenshot preview, tombol remote action `refresh`/`restart`/`ganti layout`/`screenshot`).
- [ ] Bangun halaman `/cms/alerts` (pengaturan aturan alert offline > X menit, email/webhook, riwayat log alert).
- [ ] Pastikan role **Pemantau** hanya melihat `/cms/monitoring` (dan detail layar) dalam mode read-only tanpa tombol edit atau remote command.
- [ ] Verifikasi Fase 5: jalankan `lint`, `build`, dan `test`.

---

## Fase 6 — Player (Aplikasi Layar) & Kesiapan Produksi
### Web Player (`web-player/`)
- [ ] Implementasi alur Pairing 6-digit (`PairingScreen.tsx`) yang menyimpan `screenToken`, `screenId`, dan metadata tenant secara persisten.
- [ ] Implementasi **Auto-run, Fullscreen** (dengan fallback overlay interaksi pertama), **auto-hide cursor**, dan **Screen Wake Lock API**.
- [ ] Implementasi **Dynamic Manifest Renderer**: render layout & zona dari `ScreenManifest` berdasarkan persentase, `zIndex`, shape, dan style tanpa layout hard-coded.
- [ ] Implementasi **Widget Plugin Registry** di Player untuk semua 11 tipe (`image`, `video`, `pdf` per halaman via `pdfjs-dist`, `web` iframe + deteksi blokir + auto-refresh, `running_text`, `datetime`, `rss`, `html_text`, `weather`, `countdown`, `queue_widget` realtime + TTS).
- [ ] Implementasi **Offline-First**: Service Worker + IndexedDB (`idb`) untuk cache manifest & aset media, preloader aset berikutnya, eksekusi jadwal iklan offline, serta queue sinkronisasi `ProofOfPlay` & error log saat kembali online.
- [ ] Implementasi **Heartbeat, WebSocket auto-reconnect, polling fallback, hot-reload manifest, remote command handler** (termasuk screenshot capture opsional), **per-zone React ErrorBoundary**, dan **watchdog recovery**.

### Pengujian E2E, Keamanan & Dokumentasi Final
- [ ] Implementasi E2E test alur utama: `login → buat layout → pasang ke layar → player pair & ambil manifest → putar & kirim heartbeat/proof-of-play`.
- [ ] Buat `Dockerfile` backend, `docker-compose.yml` (MySQL 8 + Backend), update `README.md` instalasi lokal, panduan deploy (Vercel + Docker/VPS), dokumentasi mode kiosk Chrome/Chromium (`--kiosk --autoplay-policy=no-user-gesture-required`), dan panduan pengguna singkat per role.
- [ ] Verifikasi final Fase 6: jalankan `lint`, `build`, unit test, dan e2e test di seluruh workspace.
