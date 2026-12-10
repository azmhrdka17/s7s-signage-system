# Checklist Deployment - Lanjutan Besok

## ✅ Yang Sudah Selesai Hari Ini

1. ✅ Backend deployed ke Vercel: `https://s7s-signage-system.vercel.app`
2. ✅ Frontend Admin deployed ke Vercel
3. ✅ Web Player deployed ke Vercel
4. ✅ Database Supabase sudah dibuat (project: `s7s-signage-db`)
5. ✅ Cleaned up 85 obsolete files
6. ✅ Converted schema MySQL → PostgreSQL

---

## 🔧 Yang Perlu Diselesaikan Besok (15-20 menit)

### **Step 1: Run Database Migration di Supabase** ⏱️ 5 menit

1. Buka **Supabase Dashboard**: https://supabase.com
2. Pilih project **s7s-signage-db**
3. Klik **SQL Editor** di sidebar kiri
4. Klik **"New query"**
5. Copy-paste SQL migration script (ada di file `MIGRATION_POSTGRESQL.sql` - akan aku buatkan)
6. Klik **"Run"** atau tekan F5
7. Tunggu sampai selesai (should see "Success")

### **Step 2: Update Backend Environment Variables di Vercel** ⏱️ 3 menit

1. Buka **Vercel Dashboard**: https://vercel.com
2. Pilih project **backend** (s7s-signage-system)
3. Klik **Settings** → **Environment Variables**
4. Tambahkan variable baru:
   - **Key**: `DATABASE_URL`
   - **Value**: `postgresql://postgres.uafkxzfstxpxzidtgmkd:Likeaboss123.@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true`
   - **Environments**: Centang **Production, Preview, Development** (semua)
5. Klik **"Save"**
6. **Redeploy** backend: Klik tab **"Deployments"** → Klik deployment terakhir → Klik **"Redeploy"**

### **Step 3: Seed Initial Data (Admin User)** ⏱️ 5 menit

**Option A: Via Supabase SQL Editor**
1. Buka **SQL Editor** di Supabase
2. Run SQL insert untuk tenant, admin user, role, permissions (script akan aku buatkan)

**Option B: Via Local Script**
1. Update `.env` backend dengan Supabase connection string
2. Run: `cd backend && npm run prisma:seed`
3. Revert `.env` kembali ke MySQL lokal

### **Step 4: Test Deployment** ⏱️ 5 menit

1. **Backend API Health Check**:
   - Buka: `https://s7s-signage-system.vercel.app/api/health`
   - Should return: `{"status":"ok"}`

2. **Frontend Admin Login**:
   - Buka URL frontend admin yang sudah deployed
   - Login dengan:
     - Email: `admin@s7s.local`
     - Password: `ChangeMeNow123!`

3. **Web Player**:
   - Buka URL web player yang sudah deployed
   - Should load without errors

---

## 📋 Info Penting untuk Besok

### **Supabase Connection Strings**

**Direct Connection (port 5432)** - Untuk migration:
```
postgresql://postgres:Likeaboss123.@db.uafkxzfstxpxzidtgmkd.supabase.co:5432/postgres
```

**Pooler Connection (port 6543)** - Untuk production app:
```
postgresql://postgres.uafkxzfstxpxzidtgmkd:Likeaboss123.@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

### **Vercel Deployment URLs**

- **Backend**: `https://s7s-signage-system.vercel.app`
- **Frontend Admin**: (cek di Vercel dashboard)
- **Web Player**: (cek di Vercel dashboard)

---

## 🐛 Jika Ada Error Besok

### Error: "Can't reach database server"
- Pastikan Supabase project status = **Active** (bukan Paused)
- Coba restart Supabase project di dashboard
- Gunakan **pooler connection string** (port 6543), bukan direct (port 5432)

### Error: Backend timeout saat migration
- Gunakan **Supabase SQL Editor** untuk run migration manual
- Jangan pakai `prisma migrate deploy` dari local

### Error: Frontend tidak bisa connect ke backend
- Cek environment variable `NEXT_PUBLIC_API_URL` di Vercel
- Pastikan **tidak ada trailing slash** di URL: `https://s7s-signage-system.vercel.app` ✅ (bukan `https://s7s-signage-system.vercel.app/` ❌)

### Error: CORS saat frontend akses backend
- Update environment variable `CORS_ORIGINS` di Vercel backend
- Tambahkan URL frontend admin dan web player

---

## 📝 Notes

- Database Supabase free tier: 500MB, cukup untuk development
- Vercel free tier: Unlimited deployments, cukup untuk demo
- Backend sudah deployed tapi belum bisa dipakai karena database masih kosong
- Migration SQL script akan aku buatkan di file terpisah

**Total waktu besok: ~15-20 menit**

---

Good luck! 🚀
