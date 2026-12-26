# Railway Volume Setup - Persistent Storage untuk Uploads

## Problem
File uploads ke `/app/uploads` hilang setiap Railway redeploy karena ephemeral filesystem.

## Solution: Railway Volume (Persistent Storage)

### Step 1: Create Volume di Railway
1. Buka Railway dashboard: https://railway.app
2. Pilih project backend
3. Klik tab **"Settings"**
4. Scroll ke **"Volumes"** section
5. Klik **"+ Add Volume"**
6. Set:
   - **Mount Path**: `/app/uploads`
   - **Size**: 1GB (atau sesuai kebutuhan)
7. Klik **"Add Volume"**

### Step 2: Redeploy Backend
Setelah volume ditambahkan, Railway akan auto-redeploy. 

**PENTING:** File uploads lama **sudah hilang**. Setelah volume active, file baru akan persistent.

### Step 3: Re-upload Media
1. Buka CMS → Media Library
2. Upload ulang file yang diperlukan
3. File akan tersimpan di volume (persistent)

### Step 4: Verify
Test upload & redeploy:
1. Upload file baru via CMS
2. Catat URL file (e.g., `/uploads/default/xxx.jpg`)
3. Redeploy backend (manual atau git push)
4. Access URL file lagi → **harusnya masih ada!**

---

## Alternative: Cloud Storage (Recommended untuk Production)

Untuk production, lebih baik pakai cloud storage:

### Opsi A: Cloudinary (Free tier 25GB)
- Daftar: https://cloudinary.com
- Install SDK: `npm install cloudinary`
- Update StorageService untuk upload ke Cloudinary

### Opsi B: AWS S3
- Setup S3 bucket
- Install SDK: `npm install @aws-sdk/client-s3`
- Update StorageService

### Opsi C: Cloudflare R2 (Cheap, S3-compatible)
- Setup R2 bucket
- Same SDK as S3
- Cheaper than S3

---

## Current Setup (Setelah Volume)

```
Railway Backend
├── /app/uploads (Volume - Persistent) ✅
│   ├── default/
│   │   └── xxx.jpg (tidak hilang walau redeploy)
│   └── tenant-xxx/
└── /app/dist (Ephemeral - reset tiap deploy)
```

---

## Notes
- Volume **hanya untuk Railway** (not Vercel)
- Vercel tidak support persistent filesystem → must use cloud storage
- Volume size bisa di-upgrade kapan saja
- Backup volume secara berkala (manual atau automated)
