# 🚀 S7S Digital Signage - Vercel + Supabase Deployment

**Platform:** Vercel (Backend + Frontend) + Supabase (PostgreSQL)  
**Cost:** 100% FREE - NO CREDIT CARD REQUIRED!  
**Time:** 30 minutes  
**Perfect for:** Development, Testing, Production (1-100 users)

---

## 🎯 Why Vercel + Supabase?

### **Vercel**
✅ **Truly free** - no credit card  
✅ Serverless backend + frontend hosting  
✅ Auto-deploy from GitHub  
✅ Global CDN  
✅ Built-in SSL  

### **Supabase**
✅ **Truly free** - no credit card  
✅ PostgreSQL 500MB free  
✅ Realtime subscriptions  
✅ Auto backups  
✅ Forever free tier  

---

## 📋 Prerequisites

- [x] GitHub account
- [ ] Vercel account → https://vercel.com (sign up with GitHub)
- [ ] Supabase account → https://supabase.com (sign up with GitHub)
- [x] Schema already PostgreSQL ✅
- [x] Code pushed to GitHub ✅

---

## 🗄️ Step 1: Create Supabase Database (5 min)

### **A. Sign Up (1 min)**

1. Go to: https://supabase.com
2. Click **"Start your project"**
3. Click **"Sign in with GitHub"**
4. Authorize Supabase
5. Done! ✅

### **B. Create Project (2 min)**

1. Dashboard → Click **"New project"**
2. Choose organization (or create new one)
3. Configure:
   - **Name:** `s7s-signage`
   - **Database Password:** Generate strong password → **SAVE THIS!**
   - **Region:** `Southeast Asia (Singapore)` (closest to Indonesia)
   - **Pricing Plan:** **Free** ✅
4. Click **"Create new project"**
5. Wait ~2 minutes (provisioning)

### **C. Get Connection String (2 min)**

After project is ready (green status):

1. Left sidebar → Click ⚙️ **"Project Settings"**
2. Click **"Database"**
3. Scroll to **"Connection string"**
4. Select **"URI"** tab
5. Copy connection string:
   ```
   postgresql://postgres:[YOUR-PASSWORD]@db.xxxxx.supabase.co:5432/postgres
   ```
6. **Replace `[YOUR-PASSWORD]`** with password dari step B.3
7. **Save this!** Need untuk Vercel

---

## ☁️ Step 2: Deploy Backend to Vercel (10 min)

### **A. Sign Up Vercel (1 min)**

1. Go to: https://vercel.com
2. Click **"Sign Up"**
3. Click **"Continue with GitHub"**
4. Authorize Vercel
5. Done! ✅

### **B. Import Backend Project (3 min)**

1. Dashboard → Click **"Add New..."** → **"Project"**
2. Click **"Import"** next to your repo `s7s-signage-system`
3. Configure:
   - **Framework Preset:** `Other` (manual)
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci && npx prisma generate && npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm ci`

### **C. Add Environment Variables (5 min)**

Scroll to **"Environment Variables"**:

Add these one by one:

```env
DATABASE_URL=postgresql://postgres:PASSWORD@db.xxxxx.supabase.co:5432/postgres
NODE_ENV=production
MAX_FILE_SIZE=100000000
UPLOAD_DIR=/tmp
```

**Generate JWT Secrets (PowerShell):**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Add hasil:
```env
JWT_SECRET=[hasil-pertama]
JWT_REFRESH_SECRET=[hasil-kedua]
```

**Note:** `CORS_ORIGINS` ditambah setelah frontend deploy

### **D. Create Vercel Serverless Config (2 min)**

**IMPORTANT:** Backend perlu config khusus untuk Vercel.

Vercel will deploy NestJS as serverless functions automatically!

Just click **"Deploy"** dan Vercel akan handle sisanya.

### **E. Wait for Deploy (3-5 min)**

Watch deployment logs. Expected:
```
Building...
✓ npm ci
✓ npx prisma generate  
✓ npm run build
Deploying...
✓ Deployment ready
```

**Get your backend URL:**
```
https://s7s-signage-system-backend.vercel.app
```

**Save this URL!**

---

## 🎨 Step 3: Deploy Frontend Admin (5 min)

### **A. Update Config (2 min)**

Create `frontend-admin/.env.production`:

```env
NEXT_PUBLIC_API_URL=https://s7s-signage-system-backend.vercel.app
NEXT_PUBLIC_WS_URL=wss://s7s-signage-system-backend.vercel.app
NEXT_PUBLIC_APP_NAME=S7S Digital Signage
```

Update `frontend-admin/next.config.js`:

```javascript
images: {
  domains: [
    'localhost',
    's7s-signage-system-backend.vercel.app',
  ],
},
```

### **B. Push to GitHub (1 min)**

```bash
git add .
git commit -m "Config: Vercel deployment"
git push origin main
```

### **C. Deploy to Vercel (2 min)**

1. Vercel Dashboard → **"Add New..."** → **"Project"**
2. Import same repo
3. Configure:
   - **Framework:** Next.js (auto)
   - **Root Directory:** `frontend-admin`
4. Add Environment Variables:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend.vercel.app
   NEXT_PUBLIC_WS_URL=wss://your-backend.vercel.app
   NEXT_PUBLIC_APP_NAME=S7S Digital Signage
   ```
5. Click **"Deploy"**

**Get URL:** `https://s7s-admin.vercel.app`

---

## 🎮 Step 4: Deploy Web Player (5 min)

### **A. Update Config (1 min)**

Create `web-player/.env.production`:

```env
VITE_API_URL=https://s7s-signage-system-backend.vercel.app
VITE_WS_URL=wss://s7s-signage-system-backend.vercel.app
```

### **B. Push to GitHub (1 min)**

```bash
git add .
git commit -m "Config: Player Vercel deployment"
git push origin main
```

### **C. Deploy to Vercel (3 min)**

1. Vercel → **"Add New..."** → **"Project"**
2. Import same repo
3. Configure:
   - **Framework:** Vite (auto)
   - **Root Directory:** `web-player`
4. Add Environment Variables
5. Click **"Deploy"**

**Get URL:** `https://s7s-player.vercel.app`

---

## 🔄 Step 5: Update Backend CORS (2 min)

Go back to backend project on Vercel:

1. Settings → Environment Variables
2. Add:
   ```env
   CORS_ORIGINS=https://s7s-admin.vercel.app,https://s7s-player.vercel.app
   ```
3. Redeploy (Deployments → Click "..." → Redeploy)

---

## 🗄️ Step 6: Run Database Migration (3 min)

### **A. Install Vercel CLI (Local)**

```bash
npm install -g vercel
```

### **B. Login & Link**

```bash
cd c:\s7s-signage-system\backend
vercel login
vercel link
```

### **C. Run Migration**

```bash
vercel env pull .env.production
npx prisma db push
npx prisma db seed
```

---

## ✅ Step 7: Verify Everything (5 min)

### **A. Test Backend**

```bash
curl https://your-backend.vercel.app/api/health
```

Expected: `{"status":"ok","database":"connected"}`

### **B. Test Frontend**

1. Open: `https://s7s-admin.vercel.app`
2. Login: `admin@example.com` / `admin123`
3. Check all pages work

### **C. Test Player**

1. Open: `https://s7s-player.vercel.app`
2. Console: `WebSocket connected`
3. Test real-time queue updates

---

## 🎉 Deployment Complete!

**Your URLs:**
- Backend: `https://your-backend.vercel.app`
- Admin: `https://s7s-admin.vercel.app`
- Player: `https://s7s-player.vercel.app`
- Database: Supabase PostgreSQL

**Default Login:**
- Admin: `admin@example.com` / `admin123`
- Operator: `operator@example.com` / `operator123`

**⚠️ CHANGE PASSWORDS!**

---

## 💰 Cost: $0/month Forever!

| Service | Free Tier |
|---------|-----------|
| Vercel Backend | 100GB bandwidth |
| Vercel Frontend | 100GB bandwidth |
| Vercel Player | 100GB bandwidth |
| Supabase DB | 500MB, 2GB transfer |
| **TOTAL** | **$0/month** ✅ |

---

## 🔄 Update Deployment

```bash
git push origin main
# Vercel auto-deploys! ✅
```

---

## 📝 Notes

**Vercel Serverless:**
- 10 second timeout (enough for most operations)
- Stateless (no file uploads to disk, use temp)
- Auto-scaling

**Supabase:**
- 500MB storage (enough for 10,000+ records)
- Auto backups
- Realtime subscriptions available

---

**Last Updated:** November 16, 2026  
**Version:** 1.0.0  
**100% FREE - NO CREDIT CARD!** ✅
