# S7S Digital Signage System - Production Deployment Guide

## 🎯 Current Status

**Code Status:** ✅ All fixes committed and pushed  
**Latest Commit:** `0f13154`  
**Deployment Status:** ⏳ Awaiting Vercel manual redeploy  

---

## 📋 What Was Fixed

### Main Issue: `TypeError: t.filter is not a function`

**Problem:**
- Backend API returns wrapped responses: `{data: User[]}`, `{items: Setting[]}`
- Frontend code expected direct arrays: `User[]`, `Setting[]`
- When `.filter()` or `.map()` was called on object instead of array → crash

**Solution:**
Added automatic response unwrapping in `src/lib/api.ts` that transparently handles:
- `{data: T, meta: {...}}` → returns `T`
- `{items: T[]}` → returns `T[]`
- Direct arrays → returns as-is

**Files Changed:**
- ✅ `src/lib/api.ts` - Core auto-unwrap logic
- ✅ `app/cms/users/page.tsx` - Simplified to use auto-unwrap
- ✅ `app/cms/settings/page.tsx` - Simplified + map `key` to `id`
- ✅ `app/cms/screens/page.tsx` - Simplified layouts fetch
- ✅ `app/cms/playlists/page.tsx` - Simplified media fetch

**Pages Fixed:**
- Manajemen User (/cms/users)
- Pengaturan (/cms/settings)
- Screens (/cms/screens)
- Playlists (/cms/playlists)
- Layouts (/cms/layouts)
- Media (/cms/media)
- And all other pages using `apiFetch`

---

## 🚀 Deployment Steps (DO THIS NOW)

### Step 1: Verify Environment Variables in Vercel

**Check these are set correctly:**

1. Go to: https://vercel.com/dashboard
2. Select project: `signage-system-two`
3. Click: **Settings** → **Environment Variables**
4. Verify these exist:

   ```
   NEXT_PUBLIC_API_URL = https://signage-system-production-7.up.railway.app
   NEXT_PUBLIC_WS_URL = wss://signage-system-production-7.up.railway.app
   NEXT_PUBLIC_APP_NAME = S7S Digital Signage
   NEXT_PUBLIC_DEFAULT_LOCALE = id
   ```

5. If missing or wrong → Add/fix them → Continue to Step 2

**Important:** All 4 variables should be enabled for **Production** environment.

### Step 2: Manual Redeploy Vercel

**Since Git integration isn't auto-triggering:**

1. Stay in Vercel dashboard
2. Click: **Deployments** tab
3. Find: Latest deployment (any commit)
4. Click: **"⋯"** (three dots menu) on the right
5. Click: **"Redeploy"**
6. **CRITICAL:** ✅ **UNCHECK "Use existing Build Cache"**
   - This forces fresh build with latest code from Git
7. Click: **"Redeploy"** button
8. Wait 2-3 minutes for build to complete
9. Status should change: Building → Ready

### Step 3: Promote to Production (If Needed)

**If you see rollback warning:**

1. After deployment is Ready
2. If there's a yellow warning about rollback
3. Click: **"Promote to Production"** button
4. This makes the new deployment live on `signage-system-two.vercel.app`

### Step 4: Clear Browser Cache

**On your browser:**

1. Open: https://signage-system-two.vercel.app
2. Hard refresh: **Ctrl + Shift + R** (Windows) or **Cmd + Shift + R** (Mac)
3. Open Console: Press **F12** → **Console** tab
4. Type and run:
   ```javascript
   localStorage.clear();
   sessionStorage.clear();
   location.reload();
   ```

### Step 5: Login and Test

**Login:**
```
Email: admin@s7s.local
Password: ChangeMeNow123!
```

**Test These Pages:**
- ✅ Dashboard - should load without errors
- ✅ Manajemen User - should show user list (no `t.filter` error)
- ✅ Pengaturan - should show settings (no error)
- ✅ Layouts - click "Buat Layout" (no 401/404)
- ✅ Screens - should load screen list
- ✅ Playlists - should load playlist list
- ✅ Media - should load media library

**Check Console (F12 → Console):**
- Should have no red errors
- Should see successful API requests in Network tab

---

## ✅ Success Criteria

After deployment, you should see:

1. **Login works** ✅
2. **All pages load without errors** ✅
3. **No "t.filter is not a function" errors** ✅
4. **No 401/404 errors when creating layout** ✅
5. **Console shows no errors** ✅
6. **Network tab shows requests to Railway backend** ✅

---

## 🐛 If Something Goes Wrong

### Error Still Shows: "t.filter is not a function"

**Check:**
1. Vercel deployment used latest commit (`0f13154` or later)
   - Deployments tab → Check commit hash
2. Browser cache fully cleared
   - Try incognito/private window
3. Network tab shows correct backend URL
   - Should be `https://signage-system-production-7.up.railway.app`

**If still failing:**
- Take screenshot of Console errors
- Take screenshot of Network tab (failed requests)
- Note which specific page throws error

### Vercel Build Fails

**Check build logs:**
1. Vercel → Deployments → Click failed deployment
2. View build logs
3. Common issues:
   - TypeScript errors (test locally: `npm run build`)
   - Missing dependencies
   - Environment variables missing

**Quick test locally:**
```bash
cd frontend-admin
npm run build
# Should succeed with no errors
```

### 401 Unauthorized Errors

**Solution:**
- Token expired
- Logout → Clear cache → Login again
- Backend should return new valid token

### Backend Not Responding

**Check Railway:**
1. Go to: https://railway.app/dashboard
2. Check backend service status (should be "Active")
3. Check logs for errors
4. Verify DATABASE_URL is set correctly

**Quick test:**
```bash
curl https://signage-system-production-7.up.railway.app/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@s7s.local","password":"ChangeMeNow123!"}'

# Should return JSON with accessToken
```

---

## 📚 Reference Documents

Created in this session:

1. **DEPLOYMENT_STATUS.md** - Full deployment status and architecture
2. **QUICK_FIX_GUIDE.md** - Common issues and quick fixes
3. **VERCEL_ENV_SETUP.md** - Environment variables setup guide
4. **README_DEPLOYMENT.md** - This file (deployment guide)

---

## 🔗 Important URLs

### Production Services
- **Frontend:** https://signage-system-two.vercel.app
- **Backend API:** https://signage-system-production-7.up.railway.app
- **API Docs (Swagger):** https://signage-system-production-7.up.railway.app/api/docs

### Dashboards
- **Vercel Dashboard:** https://vercel.com/dashboard
- **Railway Dashboard:** https://railway.app/dashboard

### Git Repository
- **Frontend Repo:** https://github.com/azmhrdka17/s7s-signage-system
- **Backend Repo:** https://github.com/boypabloz/Signage-System

---

## 📊 System Info

**Stack:**
- Frontend: Next.js 14 (App Router) + React 18 + TypeScript + Tailwind CSS
- Backend: NestJS + Prisma + PostgreSQL
- Deployment: Vercel (frontend) + Railway (backend + database)

**Credentials:**
- Admin Email: `admin@s7s.local`
- Admin Password: `ChangeMeNow123!`
- Database: Railway PostgreSQL (internal connection)

**Git Info:**
- Branch: `main`
- Latest Commit: `0f13154`
- Remote: `origin` → `azmhrdka17/s7s-signage-system`

---

## 🎉 After Successful Deployment

**Recommended Next Steps:**

1. **Change Default Password**
   - Login → Profile → Change password
   - Use strong password for production

2. **Configure Settings**
   - Go to Pengaturan (Settings)
   - Review and adjust application settings

3. **Create Test Data**
   - Create additional users
   - Create test layouts
   - Upload test media
   - Create test playlists

4. **Fix Git Auto-Deploy** (Optional)
   - Vercel → Settings → Git
   - Verify connection to correct repo
   - Enable auto-deploy on push

5. **Monitor**
   - Check Railway logs periodically
   - Monitor Vercel analytics
   - Review error logs

---

## 📞 Support

If you encounter issues not covered in this guide:

**Information to gather:**
1. Screenshot of Console errors (F12 → Console)
2. Screenshot of Network tab errors (F12 → Network)
3. Which page/action caused the error
4. Vercel deployment status (Building/Ready/Failed)
5. Railway service status (Active/Crashed)

**Check these first:**
- QUICK_FIX_GUIDE.md for common issues
- DEPLOYMENT_STATUS.md for system architecture
- VERCEL_ENV_SETUP.md for env var issues

---

**Last Updated:** 2024-12-18 06:40 UTC  
**Status:** ✅ Code Ready | ⏳ Awaiting Deployment  
**Action Required:** Manual Vercel redeploy (see Step 2 above)
