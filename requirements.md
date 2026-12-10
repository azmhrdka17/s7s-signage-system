# Requirements Specification — S7S Digital Signage CMS + Player (Commercial SaaS)

**Versi:** 2.0  
**Tanggal:** 2026-12-08  
**Status:** Menunggu Persetujuan (Tahap 0)  

---

## 1. Ringkasan Kondisi Codebase Saat Ini (Hasil Tahap 0)

Berdasarkan inspeksi langsung seluruh repository `c:\s7s-signage-system`:

| Komponen | Lokasi | Kondisi Saat Ini | Kesenjangan Terhadap Target |
| :--- | :--- | :--- | :--- |
| **Backend API** | `backend/` (NestJS 10, Prisma 5, TypeScript) | Memiliki modul antrian (`QueueModule`, endpoint `POST /api/signage/:clientId/queue/call`), `WebsocketModule` (`SignageGateway` dual-mode legacy + JWT), dan fondasi parsial uncommitted dari sesi sebelumnya (`AuthModule`, `UserModule`, `RoleModule`, `AuditModule`, `SettingsModule`, `PrismaService` dengan soft-delete `$extends`). `MediaModule` dan `SignageModule` saat ini dalam kondisi stubbed. | Belum ada migration MySQL bersih (`migration_lock.toml` masih `sqlite`), belum ada rate limiting/Helmet/Swagger/ValidationPipe global, `User` belum memiliki status `isActive`, `AuditModule` belum punya endpoint query, seed role/permission belum sesuai spesifikasi SPV/Pemantau terbaru, dan belum ada modul Fase 2–5 (Layout/Zone/Pairing, Media Library + Storage Adapter + Plugin Registry, Advertising/Scheduler/Proof-of-Play/Report, Monitoring/Alert). |
| **Database** | `backend/prisma/schema.prisma` | Sudah beralih ke provider `mysql` dengan 18 tabel (`Tenant`, `User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `RefreshToken`, `AuditLog`, `Setting`, `MediaAsset`, `MediaType`, `Layout`, `LayoutZone`, `Playlist`, `PlaylistItem`, `Screen`, `ScreenPairingCode`, `QueueSlot`). `schema-old-postgresql.prisma` masih ada sebagai arsip. | Belum ada tabel untuk Fase 3–5: `MediaFolder`, `MediaTag`, `Advertiser`, `Campaign`, `CampaignSchedule`, `CampaignTarget`, `ProofOfPlay`, `ScreenCommand`, `AlertRule`, `AlertLog`, `ContentApproval`, serta kolom `isActive` pada `User`, `groupName`/`location`/`screenshotUrl` pada `Screen`, `rules`/`transition`/`loop` pada `Playlist`/`PlaylistItem`, dan `approvalStatus` pada konten/iklan. |
| **CMS Frontend** | `frontend-admin/` (Next.js 14 App Router, Tailwind, TypeScript) | Masih berupa prototype awal: `/` (menu pilihan), `/operator` (pemanggil antrian dengan `CLIENT_ID = 'PRAMITHA'` hardcoded), `/admin` (upload & form konten lama), `/layout-editor` (editor koordinat statis berbasis 11 box hardcoded). | Belum ada halaman Login, RBAC menu guard, Manajemen User & Role, Audit Log, Media Library, Layout Editor visual drag & drop + resize berbasis persen & z-index, Playlist Editor, Screen & Pairing Manager, Advertiser/Campaign/Scheduler + Laporan CSV/PDF, Monitoring Dashboard + Remote Action, Settings, serta sistem i18n. |
| **Player App** | `web-player/` (Vite + React 18 + TypeScript + Socket.IO) | Memiliki komponen tampilan dasar (`SignagePlayer.tsx` dengan layout 1920x1080 hardcoded, `QueueBox`, `VideoPlayer`, `SlideShow`, `ScheduleTable`, `RunningText`, `DateTime`, dan `utils/tts.ts` Web Speech API). | Belum ada pairing 6-digit + token device, dynamic manifest renderer, plugin widget lengkap (PDF, Web/iFrame + fallback, RSS, Weather, Countdown, HTML, Queue dinamis), offline-first (Service Worker + IndexedDB + preload), heartbeat, watchdog, per-zone ErrorBoundary, fullscreen/cursor-hide/Wake Lock API, Proof-of-Play reporting, dan remote command handler. |
| **Dokumen Lama** | `specs/` | Berisi `01-requirements.md`, `02-design.md`, `03-tasks.md` lama dengan scope terbatas "Month 1 MVP" yang mengeluarkan fitur iklan, PDF/RSS/Weather/Web/Countdown, offline cache, approval, dan alerting ke luar scope. | Digantikan oleh spesifikasi lengkap Fase 1–6 dalam `requirements.md`, `design.md`, dan `tasks.md` di root repository. |

---

## 2. Prinsip & Aturan Non-Fungsional Wajib

### 2.1 Zero Hard-Coding & Full Dinamis
- **REQ-ARCH-001:** Tidak boleh ada konten, ukuran/posisi layout, daftar role/permission, jadwal, URL API/storage, warna tema, teks UI, atau konfigurasi player yang ditulis permanen (hard-coded) di dalam kode aplikasi.
- **REQ-ARCH-002:** Seluruh secret, kredensial, koneksi DB, konfigurasi JWT, driver storage (`local` / `s3`), SMTP/webhook, dan URL backend/frontend wajib dibaca dari environment variable dan terdokumentasi di `.env.example` pada masing-masing workspace.
- **REQ-ARCH-003:** Seluruh teks antarmuka pengguna (CMS, Operator, Player, dan pesan validasi/error API terstruktur) wajib menggunakan sistem **i18n** berbasis kamus bahasa (default `id` / Bahasa Indonesia, siap multi-bahasa seperti `en` dengan switcher bahasa yang tersimpan per user/tenant/screen).

### 2.2 Multi-Tenant SaaS Isolation
- **REQ-TENANT-001:** Semua entitas operasional utama wajib memiliki kolom `tenant_id` (`users`, `roles`, `audit_logs`, `settings`, `media_folders`, `media_assets`, `layouts`, `playlists`, `screens`, `screen_pairing_codes`, `advertisers`, `campaigns`, `proof_of_plays`, `alert_rules`, `alert_logs`, `queue_slots`).
- **REQ-TENANT-002:** Setiap query API terautentikasi wajib mengisolasi data berdasarkan `tenantId` dari token/konteks tenant sehingga satu klien (tenant) tidak dapat membaca atau memodifikasi data tenant lain.
- **REQ-TENANT-003:** Registrasi/pengelolaan tenant dan konfigurasi per tenant (nama organisasi, zona waktu default, interval heartbeat default, threshold alert offline, mata uang/tarif default, bahasa default) dapat dikelola melalui API/Settings dinamis.

### 2.3 Integrasi Modul Antrian Existing
- **REQ-QUEUE-001:** Modul pemanggil antrian yang sudah ada (`QueueModule` dan halaman `/operator`) wajib tetap berfungsi dan terintegrasi ke sistem multi-tenant & `queue_widget` dinamis.
- **REQ-QUEUE-002:** Perubahan nomor antrian dari operator harus langsung memicu event realtime (`queue:call` & kompatibilitas `queue:{clientId}`) ke semua player yang menampilkan widget antrian pada tenant/layar terkait, lengkap dengan highlight visual dan TTS (Text-to-Speech) yang dapat dikonfigurasi.
- **REQ-QUEUE-003:** Data uji lama (`Client`, `SignageContent`, dll.) di-reset dan skema database dikelola sepenuhnya melalui Prisma Migration untuk MySQL.

---

## 3. Kebutuhan Fungsional Per Fase

### Fase 1 — Auth, Role, dan Permission (RBAC)
- **REQ-F1-01 (Autentikasi JWT):** Pengguna login menggunakan email & password; sistem mengembalikan `accessToken` (berumur pendek) dan `refreshToken` (disimpan ter-hash SHA-256 di DB dengan rotasi token saat refresh). Password di-hash menggunakan `bcrypt` (atau `argon2`).
- **REQ-F1-02 (Keamanan Auth):** Endpoint login, refresh, dan ganti password dilindungi rate limiting (`@nestjs/throttler`), mendukung `logout` (revoke refresh token aktif/semua sesi), `mustChangePassword` flow, serta `changePassword` oleh pengguna terautentikasi.
- **REQ-F1-03 (Role & Permission Dinamis):** Role tersimpan di database (bukan enum hard-coded), scoped per `tenant_id`, dan terhubung ke daftar `permissions` granular.
- **REQ-F1-04 (Seed Role Bawaan):** Migration + seed menyediakan 4 role bawaan per tenant:
  1. **Editor:** Membuat, mengubah, dan menghapus layout, playlist, serta media. Tidak dapat mengelola user, role, atau persetujuan final/laporan iklan.
  2. **Pemantau:** Akses read-only untuk melihat dashboard monitoring dan status/detail layar; tanpa akses ubah/hapus/aksi destruktif.
  3. **SPV (Supervisor):** Semua hak akses Editor + mengelola pengiklan/kampanye/jadwal iklan, melakukan approve/reject konten/kampanye, mengelola user (CRUD & aktif/nonaktif), dan melihat laporan serta audit log.
  4. **Super Admin / Tenant Admin:** Akses penuh seluruh modul dan manajemen role/settings dalam tenant-nya.
- **REQ-F1-05 (Manajemen User & Role UI + API):** Halaman CMS untuk CRUD User (termasuk aktif/nonaktif `isActive`, reset password, assign multi-role) dan CRUD Role (assign permission matriks dinamis). User nonaktif (`isActive = false`) langsung ditolak saat request/login/refresh.
- **REQ-F1-06 (Enforcement Backend & Frontend):** Setiap endpoint dilindungi `JwtAuthGuard` + `RbacGuard` yang memeriksa permission terbaru dari database; frontend CMS menyembunyikan menu, tombol aksi, dan memblokir route yang tidak diizinkan oleh permission user.
- **REQ-F1-07 (Audit Log):** Setiap aktivitas penting (login, logout, perubahan user/role/setting, CRUD media/layout/playlist/screen, approval konten, perubahan campaign/iklan, remote command) dicatat di `audit_logs` (siapa, tenant, aksi, resource, diff perubahan, IP, user-agent, waktu) dan dapat dilihat/difilter/dipaginasi melalui halaman Audit Log CMS.

### Fase 2 — Layout Multi-Layar dan Layout Dinamis
- **REQ-F2-01 (Hierarki Entitas):** `Screen` (layar fisik) → memakai `Layout` aktif (atau terjadwal) → berisi banyak `LayoutZone` → tiap zona memutar `Playlist` (berisi item media/widget) atau `Widget` langsung.
- **REQ-F2-02 (Layout Editor Visual):** Editor berbasis canvas skalabel dengan drag & drop dan resize untuk membuat/mengubah zona berdasarkan persentase (`x%`, `y%`, `width%`, `height%`), `zIndex`, rotasi/shape/border/background/opacity, snap-to-grid, layer ordering, dan multi-zona (split 2 kolom, L-shape, header + body + ticker, grid 2x2, full screen, portrait).
- **REQ-F2-03 (Multi-Resolusi & Orientasi):** Layout mendukung preset maupun custom resolusi (mis. 1920x1080, 3840x2160, 1080x1920, 1366x768) dan orientasi (`landscape` / `portrait`) dengan preview canvas yang menskalakan rasio secara akurat.
- **REQ-F2-04 (Template & Kustomisasi):** Tersedia template layout bawaan (seed) yang dapat di-clone menjadi layout baru, serta kemampuan menandai/menyimpan layout buatan sendiri sebagai template tenant.
- **REQ-F2-05 (Multi-Layar & Multi-Jadwal):** Satu layout dapat dipasang ke banyak layar, dan setiap layar dapat memiliki layout default maupun jadwal pergantian layout/kampanye yang berbeda.
- **REQ-F2-06 (Pairing & Metadata Layar):** Admin men-generate kode pairing 6 karakter alfanumerik (bermasa berlaku terbatas, mis. 10 menit) di CMS; player memasukkan kode tersebut untuk mendapatkan `screenToken` + `screenId`. Layar dapat diberi nama, grup (`groupName`), lokasi (`location`), resolusi target, serta ditugaskan layout.

### Fase 3 — Media dan Widget (Plugin/Registry System)
- **REQ-F3-01 (Plugin/Registry Architecture):** Tipe konten dan widget terdaftar pada registry dinamis (`media_types` di DB + renderer registry di Player & schema validator di Backend/CMS) sehingga tipe baru dapat ditambahkan tanpa mengubah logika inti layout/player.
- **REQ-F3-02 (Tipe Media & Widget Wajib):**
  1. `image` — JPG/PNG/WebP/GIF.
  2. `video` — MP4/WebM (dengan ekstraksi/input durasi).
  3. `pdf` — Dokumen PDF yang dirender per halaman dengan durasi per halaman yang dapat dikonfigurasi.
  4. `web` — Halaman web/URL via iframe dengan interval auto-refresh dan deteksi/penanganan situs yang memblokir iframe (`X-Frame-Options` / CSP) beserta pesan fallback ramah layar.
  5. `running_text` — Ticker teks berjalan dengan konfigurasi kecepatan, arah (`left`/`right`), warna teks, latar, font, dan ukuran.
  6. `datetime` — Jam dan tanggal dengan format, timezone, bahasa/locale, dan gaya tampilan yang dikonfigurasi.
  7. `rss` — RSS/Atom feed dengan URL, jumlah item, interval refresh, dan caching di backend agar player ringan serta terhindar dari masalah CORS.
  8. `html_text` — Teks/HTML sederhana yang disanitasi di backend sebelum disimpan/dikirim.
  9. `weather` — Widget cuaca (lokasi, unit C/F, interval refresh, data diambil/di-cache lewat backend/adapter konfigurasi).
  10. `countdown` — Hitung mundur ke tanggal/waktu target dengan label dan pesan selesai dinamis.
  11. `queue_widget` — Widget antrian realtime yang terhubung ke modul antrian (`QueueSlot`) dengan konfigurasi jumlah loket/slot, tampilan warna/highlight, dan opsi TTS.
- **REQ-F3-03 (Media Library & Storage Adapter):** Upload dengan validasi MIME type, ekstensi, magic-byte/ukuran maksimal (via env), pembuatan thumbnail otomatis, pengelompokan folder & tag, pencarian & filter, serta `StorageAdapter` (`local` atau `s3`-compatible) yang dipilih via `STORAGE_DRIVER`.
- **REQ-F3-04 (Playlist & Aturan Tampil):** Playlist mendukung pengurutan item (`orderIndex`), durasi per item, efek transisi (`none`, `fade`, `slide`), mode loop, serta aturan tampil per item (hari aktif dalam seminggu dan rentang jam tayang, plus status approval jika diaktifkan).

### Fase 4 — Iklan Berbayar dan Penjadwalan
- **REQ-F4-01 (Advertiser & Campaign):** Entitas `Advertiser` (klien pengiklan, kontak, catatan) dan `Campaign` (judul, advertiser, media/playlist iklan, periode tanggal mulai–selesai, beberapa jendela jam tayang seperti `08:00–10:00` dan `14:00–16:00`, hari tayang, prioritas, frekuensi `x` kali per jam atau per loop, durasi tayang, target ke layar/grup/layout/zone tertentu, status `draft | pending_approval | approved | active | paused | completed | rejected`, serta nilai kontrak/tarif).
- **REQ-F4-02 (Approval Konten/Campaign):** Mendukung workflow persetujuan konten/iklan oleh **SPV** atau **Super Admin** sebelum aktif tayang di player.
- **REQ-F4-03 (Scheduler UI & Deteksi Bentrok):** Tampilan jadwal dalam mode **Tabel** dan **Kalender** per layout dan zone, dilengkapi **deteksi bentrok jadwal** (overlap tanggal + hari + jam + target layout/zone yang melebihi kapasitas/slot atau prioritas sama) sebelum jadwal disimpan/diaktifkan.
- **REQ-F4-04 (Manifest Builder Backend):** Backend menghitung kompilasi layout + playlist + iklan terjadwal (aturan jam/hari/prioritas/frekuensi) menjadi **Screen Manifest** terversi (`version` / `etag`) untuk dikirim ke player agar player dapat mengeksekusinya secara deterministik bahkan saat offline.
- **REQ-F4-05 (Proof of Play):** Player mencatat setiap penayangan item/iklan (`campaignId`, `mediaAssetId`, `screenId`, `zoneId`, `startedAt`, `endedAt`, `durationSec`, `status`) ke local queue/IndexedDB lalu menyinkronkannya secara batch ke backend.
- **REQ-F4-06 (Laporan Iklan):** Ringkasan dan detail jumlah tayang & total durasi per iklan, advertiser, layar, dan rentang periode, disertai export **CSV** dan **PDF** siap cetak sebagai bukti tayang ke pengiklan.

### Fase 5 — Dashboard Monitoring
- **REQ-F5-01 (Status Layar Realtime):** Daftar seluruh layar dengan status **Online**, **Warning** (terlambat heartbeat atau ada error zona), dan **Offline** (melewati batas timeout heartbeat yang dikonfigurasi di Settings/env). Pembaruan status dikirim realtime via WebSocket/SSE ke dashboard CMS.
- **REQ-F5-02 (Detail Layar):** Menampilkan nama, grup, lokasi, layout aktif, konten/iklan yang sedang tayang, versi player, resolusi aktual, `lastSeen`, uptime sesi, dan pesan error terakhir per zona/player.
- **REQ-F5-03 (Ringkasan Monitoring):** Kartu ringkasan jumlah layar online/warning/offline, daftar iklan yang sedang aktif tayang, dan konten yang gagal dimuat.
- **REQ-F5-04 (Aksi Jarak Jauh / Remote Commands):** Tombol perintah jarak jauh ke layar tertentu atau grup layar: `refresh` (muat ulang manifest/media), `restart` (reload aplikasi player), `switch_layout` (ganti layout cepat), dan `capture_screenshot` (meminta player mengirim snapshot canvas/preview terbaru jika didukung browser).
- **REQ-F5-05 (Alerting Offline):** Background job/scheduler memeriksa layar yang offline lebih dari `X` menit (konfigurasi dinamis per tenant) dan mengirim notifikasi melalui **Email (SMTP)** dan/atau **Webhook (HTTP POST JSON)** serta mencatat riwayat alert agar tidak spam berulang.
- **REQ-F5-06 (Akses Pemantau):** User dengan role **Pemantau** hanya melihat halaman monitoring & detail layar secara read-only tanpa tombol edit, hapus, atau perintah jarak jauh.

### Fase 6 — Player (Aplikasi Layar)
- **REQ-F6-01 (Aplikasi Terpisah & Auto-Run):** Aplikasi web khusus player yang setelah dipairing menyimpan kredensial layar secara persisten dan otomatis memutar manifest saat dibuka.
- **REQ-F6-02 (Fullscreen, Kursor, Wake Lock):** Masuk ke mode fullscreen otomatis saat mulai (dengan tombol overlay fallback ramah sentuh/klik bila browser memblokir Auto-Fullscreen tanpa user gesture), menyembunyikan kursor saat idle/tayang, menggunakan **Screen Wake Lock API** untuk mencegah layar tidur, dan menyediakan dokumentasi flag Chrome/Chromium kiosk (`--kiosk --autoplay-policy=no-user-gesture-required`).
- **REQ-F6-03 (Render Dinamis Manifest):** Membaca `ScreenManifest` dari backend/cache dan merender setiap zona menggunakan koordinat persentase, `zIndex`, style zona, serta plugin widget/media registry tanpa komponen layout hard-coded.
- **REQ-F6-04 (Offline-First & Preload):** Menggunakan Service Worker + IndexedDB untuk menyimpan manifest, aset gambar/video/PDF, serta antrian log `ProofOfPlay` dan `Heartbeat`. Melakukan preloading media berikutnya; tetap memutar playlist dan jadwal iklan sesuai manifest saat koneksi terputus, dan menyinkronkan log tertunda otomatis saat kembali online.
- **REQ-F6-05 (Resiliensi, Watchdog & Error Isolation):**
  - Heartbeat berkala ke backend (interval dari konfigurasi).
  - Auto-reconnect WebSocket dengan exponential backoff + polling fallback untuk cek pembaruan manifest.
  - Auto-reload manifest bila ada update jadwal/layout dari CMS.
  - React ErrorBoundary per zona sehingga kegagalan satu zona tidak menjatuhkan layar lain, serta watchdog timer yang memulihkan zona macet atau melakukan recovery otomatis.

---

## 4. Kualitas, Keamanan, Dokumentasi, dan Pengujian
- **REQ-QUAL-01:** Seluruh endpoint menggunakan DTO `class-validator` + `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`), `helmet`, CORS berbasis env (`CORS_ORIGINS`), sanitasi HTML (`sanitize-html`), dan proteksi upload file.
- **REQ-QUAL-02:** Endpoint daftar berukuran besar (`audit_logs`, `proof_of_plays`, `media_assets`, `screens`, `campaigns`) wajib mendukung pagination, filter, sorting, serta index DB yang tepat.
- **REQ-QUAL-03:** Dokumentasi API otomatis menggunakan **Swagger/OpenAPI** (`/api/docs`) yang bisa diaktifkan/dikonfigurasi via env.
- **REQ-QUAL-04:** Pengujian mencakup **unit test** (logika penjadwalan/deteksi bentrok/manifest builder dan RBAC guard/service) serta **E2E test** alur utama (`login → buat layout → pasang ke layar → player mengambil manifest & mencatat proof of play`).
- **REQ-QUAL-05:** UI CMS profesional, responsif, konsisten, dengan loading/empty/error state di setiap halaman.
- **REQ-QUAL-06:** Dokumentasi lengkap: `README.md` instalasi lokal, panduan deploy (Vercel untuk frontend, Docker/VPS untuk backend + MySQL), panduan kiosk Chrome/Chromium, dan panduan pengguna singkat per role (Super Admin, SPV, Editor, Pemantau).
