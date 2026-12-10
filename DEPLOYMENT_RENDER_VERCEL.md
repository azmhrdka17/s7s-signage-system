# 🚀 S7S Digital Signage - Deployment Guide (Render + Vercel)

**Platform:** Render.com + Aiven MySQL + Vercel  
**Cost:** 100% FREE!  
**Time:** 30 minutes  
**Best for:** Development, Testing, Small Production

---

## 🎯 Platform Combo (Semua Gratis!)

| Service | Platform | Free Tier | Purpose |
|---------|----------|-----------|---------|
| **Backend** | Render.com | 750 hours/month | NestJS API + WebSocket |
| **Database** | Aiven MySQL | 1GB free | MySQL 8.0 database |
| **Frontend** | Vercel | 100GB bandwidth | Next.js Admin CMS |
| **Player** | Vercel | 100GB bandwidth | React Web Player |

**Total Cost: $0/bulan** ✅

---

## ⚠️ Tradeoffs Free Tier

**Render.com:**
- ⚠️ **Cold start** setelah 15 menit inactive (~30-60 detik boot time)
- ⚠️ Slower build times
- ✅ Good for development/testing/demo
- ✅ 750 hours = cukup untuk 1 service 24/7

**Aiven MySQL:**
- ✅ **1GB storage** gratis (cukup untuk 1000+ records)
- ✅ No cold start (always on)
- ✅ Automated backups
- ⚠️ Limited to 1 database

**Vercel:**
- ✅ No cold start (edge caching)
- ✅ Global CDN (super fast)
- ✅ 100GB bandwidth (cukup untuk 100-500 users)

---

## 📋 Prerequisites

- [x] GitHub account
- [ ] Render.com account → Sign up: https://render.com
- [ ] Aiven account → Sign up: https://aiven.io
- [ ] Vercel account → Sign up: https://vercel.com
- [x] Code fixes applied
- [x] Code pushed to GitHub

---

## 🗄️ Step 1: Create Free MySQL Database (Aiven) - 5 min

### **A. Sign Up Aiven (2 min)**

1. Go to https://aiven.io
2. Click **"Start Free"**
3. Sign up with GitHub/Google
4. Skip payment info (not required for free tier)

### **B. Create MySQL Service (3 min)**

1. Dashboard → Click **"Create Service"**
2. Select **"MySQL"**
3. Plan: Choose **"Hobbyist" (FREE)** ✅
4. Cloud: Choose **"AWS"** → Region: **"us-east-1"** (closest to Render)
5. Service name: `s7s-mysql`
6. Click **"Create Service"**
7. Wait ~2-3 minutes untuk provisioning

### **C. Get Connection String (1 min)**

1. Click your MySQL service
2. Go to **"Overview"** tab
3. Find **"Service URI"** → Click **"Show"**
4. Copy connection string:
   ```
   mysql://avnadmin:PASSWORD@mysql-xxxxx.aivencloud.com:12345/defaultdb?ssl-mode=REQUIRED
   ```
5. **Save this!** Need untuk Render

**Note:** Aiven uses SSL by default (secure)

---

## 🚂 Step 2: Deploy Backend to Render (10 min)

### **A. Sign Up Render (1 min)**

1. Go to https://render.com
2. Sign up with GitHub
3. Authorize Render to access your repos

### **B. Create Web Service (3 min)**

1. Dashboard → Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository: `s7s-signage-system`
3. Configure:
   - **Name:** `s7s-backend`
   - **Region:** `Oregon (US West)` (cheapest for free tier)
   - **Branch:** `main`
   - **Root Directory:** `backend`
   - **Runtime:** `Node`
   - **Build Command:** `npm ci && npx prisma generate && npm run build`
   - **Start Command:** `npx prisma db push && node dist/main.js`
4. **Instance Type:** `Free` ✅
5. Click **"Create Web Service"**

### **C. Configure Environment Variables (5 min)**

Render Dashboard → Your service → **"Environment"** tab:

**Add these variables:**

```env
DATABASE_URL=mysql://avnadmin:PASSWORD@mysql-xxxxx.aivencloud.com:12345/defaultdb?ssl-mode=REQUIRED
PORT=10000
NODE_ENV=production
MAX_FILE_SIZE=100000000
UPLOAD_DIR=./uploads
```

**Generate JWT Secrets:**

Open PowerShell/CMD:
```bash
# Generate JWT_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate JWT_REFRESH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Add hasil output:
```env
JWT_SECRET=[hasil-command-pertama]
JWT_REFRESH_SECRET=[hasil-command-kedua]
```

**Note:** `CORS_ORIGINS` will be added after frontend deployment.

Click **"Save Changes"** → Render will auto-redeploy

### **D. Wait for Deploy (5 min)**

Watch logs di **"Logs"** tab:

**Expected:**
```
==> Cloning from GitHub...
==> Installing dependencies...
==> Running build...
✓ npm ci
✓ npx prisma generate
✓ npm run build
==> Starting service...
✓ npx prisma db push
✓ node dist/main.js
Backend server running on http://0.0.0.0:10000
```

**Status:** 🟢 **Live**

### **E. Get Backend URL (1 min)**

Your service URL: `https://s7s-backend.onrender.com`

**Save this URL!** Need untuk frontend config

---

## ☁️ Step 3: Deploy Frontend Admin to Vercel (5 min)

### **A. Create .env.production (2 min)**

Create file: `frontend-admin/.env.production`

```env
NEXT_PUBLIC_API_URL=https://s7s-backend.onrender.com
NEXT_PUBLIC_WS_URL=wss://s7s-backend.onrender.com
NEXT_PUBLIC_APP_NAME=S7S Digital Signage
```

### **B. Update next.config.js (1 min)**

Edit: `frontend-admin/next.config.js`

```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [
      'localhost',
      's7s-backend.onrender.com', // Your Render domain
    ],
  },
}

module.exports = nextConfig
```

### **C. Push to GitHub (1 min)**

```bash
cd c:\s7s-signage-system

git add frontend-admin/.env.production
git add frontend-admin/next.config.js

git commit -m "Config: Frontend production for Render"

git push origin main
```

### **D. Deploy to Vercel (3 min)**

1. Go to https://vercel.com/dashboard
2. Click **"Add New..."** → **"Project"**
3. Import your GitHub repo
4. Configure:
   - **Framework:** Next.js (auto-detected)
   - **Root Directory:** `frontend-admin`
5. **Environment Variables:**
   ```
   NEXT_PUBLIC_API_URL = https://s7s-backend.onrender.com
   NEXT_PUBLIC_WS_URL = wss://s7s-backend.onrender.com
   NEXT_PUBLIC_APP_NAME = S7S Digital Signage
   ```
6. Click **"Deploy"**
7. Wait ~2-3 minutes

**URL:** `https://s7s-admin.vercel.app` (save it!)

---

## 🎮 Step 4: Deploy Web Player to Vercel (5 min)

### **A. Create .env.production (1 min)**

Create file: `web-player/.env.production`

```env
VITE_API_URL=https://s7s-backend.onrender.com
VITE_WS_URL=wss://s7s-backend.onrender.com
```

### **B. Push to GitHub (1 min)**

```bash
git add web-player/.env.production

git commit -m "Config: Player production for Render"

git push origin main
```

### **C. Deploy to Vercel (3 min)**

1. Vercel Dashboard → **"Add New..."** → **"Project"**
2. Import same GitHub repo
3. Configure:
   - **Framework:** Vite (auto-detected)
   - **Root Directory:** `web-player`
4. **Environment Variables:**
   ```
   VITE_API_URL = https://s7s-backend.onrender.com
   VITE_WS_URL = wss://s7s-backend.onrender.com
   ```
5. Click **"Deploy"**

**URL:** `https://s7s-player.vercel.app` (save it!)

---

## 🔄 Step 5: Update Backend CORS (2 min)

Render Dashboard → Your backend service → **"Environment"**:

Add variable:
```env
CORS_ORIGINS=https://s7s-admin.vercel.app,https://s7s-player.vercel.app
```

Click **"Save Changes"** → Auto-redeploys (~1 min)

---

## ✅ Step 6: Verify Everything Works (5 min)

### **A. Test Backend**

```bash
curl https://s7s-backend.onrender.com/api/health
```

**Expected:**
```json
{"status":"ok","database":"connected"}
```

**Note:** First request might be slow (~30-60s) due to cold start

### **B. Test Frontend Admin**

1. Open: `https://s7s-admin.vercel.app`
2. Login:
   - Email: `admin@example.com`
   - Password: `admin123`
3. Check:
   - ✅ Dashboard loads
   - ✅ No CORS errors
   - ✅ All 13 pages work

### **C. Test Web Player**

1. Open: `https://s7s-player.vercel.app`
2. Console: `WebSocket connected`
3. Test real-time:
   - Admin → Operator
   - Call queue number
   - Player updates instantly ✅

---

## 🎉 Deployment Complete!

### **Your Production URLs:**

| Service | URL |
|---------|-----|
| **Backend API** | `https://s7s-backend.onrender.com` |
| **Admin CMS** | `https://s7s-admin.vercel.app` |
| **Web Player** | `https://s7s-player.vercel.app` |
| **Database** | Aiven MySQL (internal) |

### **Default Login:**
- Admin: `admin@example.com` / `admin123`
- Operator: `operator@example.com` / `operator123`

**⚠️ CHANGE PASSWORDS IMMEDIATELY!**

---

## 🔐 Post-Deployment (5 min)

### **1. Change Passwords**
1. Login as admin
2. Users → Edit → Change password
3. Repeat for operator

### **2. Test Cold Start**
1. Wait 15 minutes (backend sleeps)
2. Reload frontend (akan trigger wake-up)
3. First request ~30-60s, subsequent requests fast

---

## 💰 Cost Summary

| Service | Plan | Cost | Limits |
|---------|------|------|--------|
| **Render** | Free | $0 | 750 hours, cold start after 15 min |
| **Aiven MySQL** | Hobbyist | $0 | 1GB storage, 1 database |
| **Vercel (Admin)** | Hobby | $0 | 100GB bandwidth |
| **Vercel (Player)** | Hobby | $0 | 100GB bandwidth |
| **TOTAL** | - | **$0/month** | Good for 10-50 users |

---

## 🔄 Update Deployment

```bash
# Make changes locally
# Test locally
# Push to GitHub
git push origin main

# Render: Manual redeploy (Dashboard → Manual Deploy)
# Vercel: Auto-redeploys automatically
```

---

## ⚡ Performance Tips

### **Reduce Cold Start Impact:**

1. **Keep service warm** (optional):
   - Setup cron job to ping every 10 minutes
   - Use https://cron-job.org (free)
   - URL: `https://s7s-backend.onrender.com/api/health`

2. **Loading state di frontend**:
   ```typescript
   if (loading) {
     return <div>Loading... (may take 30s if cold start)</div>
   }
   ```

3. **Upgrade to paid** ($7/month) for no cold start

---

## 🐛 Troubleshooting

### **Backend 503 Error (Cold Start)**

**Symptoms:** First request after 15 min takes 30-60s

**Solution:**
- This is normal for free tier
- Wait 60s and retry
- Or implement keep-warm cron job

---

### **Database Connection Error**

**Symptoms:** Backend crashes with "Can't reach database"

**Solution:**
1. Check DATABASE_URL in Render environment
2. Verify Aiven MySQL is running
3. Test connection:
   ```bash
   mysql -h mysql-xxxxx.aivencloud.com -P 12345 -u avnadmin -p
   ```

---

### **CORS Error**

**Symptoms:** Frontend can't connect to backend

**Solution:**
1. Check CORS_ORIGINS includes both Vercel URLs
2. Restart Render service (Manual Deploy)
3. Clear browser cache

---

### **Build Failed on Render**

**Common causes:**
- Missing node_modules
- Prisma generate failed
- TypeScript errors

**Solution:**
1. Check Render logs
2. Test build locally:
   ```bash
   cd backend
   npm ci
   npx prisma generate
   npm run build
   ```
3. Fix errors, push to GitHub
4. Trigger manual redeploy on Render

---

## 📊 Monitoring

### **Render:**
- Dashboard → Service → **Metrics**
- Shows: CPU, Memory, Response time
- **Logs** tab for real-time logs

### **Aiven:**
- Dashboard → Service → **Metrics**
- Shows: Connections, Queries, Storage
- **Logs** tab for database logs

### **Vercel:**
- Dashboard → Project → **Analytics**
- Shows: Page views, Performance
- **Deployments** for build logs

---

## 🔄 Upgrade Path

**When to upgrade:**
- Cold starts annoying users
- Need faster performance
- Need more database storage

**Paid options:**
- **Render Starter:** $7/month (no cold start)
- **Aiven Business:** $13/month (5GB storage)
- **Vercel Pro:** $20/month (1TB bandwidth)

**Total paid:** ~$40/month for production

---

## ✅ Deployment Checklist

- [ ] Aiven MySQL created & running
- [ ] Render backend deployed & live
- [ ] Vercel frontend admin deployed
- [ ] Vercel web player deployed
- [ ] CORS_ORIGINS updated
- [ ] Backend health check OK
- [ ] Frontend login works
- [ ] WebSocket connected
- [ ] Real-time updates work
- [ ] Passwords changed
- [ ] (Optional) Keep-warm cron setup

---

## 🎯 Final Notes

**Free Tier Perfect For:**
- ✅ Development & Testing
- ✅ Demo presentations
- ✅ Small deployments (1-10 screens)
- ✅ Prototyping

**Consider Paid If:**
- ⚠️ Cold starts are problematic
- ⚠️ Need 24/7 fast response
- ⚠️ 50+ concurrent users
- ⚠️ Production SLA requirements

---

**Last Updated:** November 16, 2026  
**Version:** 1.0.0  
**Total Cost:** $0/month  
**Deployment Time:** ~30 minutes
