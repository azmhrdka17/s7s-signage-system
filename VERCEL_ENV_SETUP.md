# Vercel Environment Variables Setup

## ⚙️ Required Environment Variables

Vercel project `signage-system-two` needs these environment variables:

### Production Environment

| Variable | Value | Description |
|----------|-------|-------------|
| `NEXT_PUBLIC_API_URL` | `https://signage-system-production-7.up.railway.app` | Backend API base URL |
| `NEXT_PUBLIC_WS_URL` | `wss://signage-system-production-7.up.railway.app` | WebSocket URL for realtime |
| `NEXT_PUBLIC_APP_NAME` | `S7S Digital Signage` | Application display name |
| `NEXT_PUBLIC_DEFAULT_LOCALE` | `id` | Default language (id/en) |

---

## 🔧 How to Set in Vercel Dashboard

### Method 1: Via Dashboard (Recommended)

1. **Go to Project Settings**
   - Open: https://vercel.com/dashboard
   - Select project: `signage-system-two`
   - Click: **Settings** tab
   - Click: **Environment Variables** in left sidebar

2. **Add Each Variable**
   - Click: **"Add New"** button
   - **Key:** `NEXT_PUBLIC_API_URL`
   - **Value:** `https://signage-system-production-7.up.railway.app`
   - **Environment:** Select `Production`, `Preview`, `Development` (all)
   - Click: **"Save"**

3. **Repeat for All Variables**
   - Add `NEXT_PUBLIC_WS_URL`
   - Add `NEXT_PUBLIC_APP_NAME`
   - Add `NEXT_PUBLIC_DEFAULT_LOCALE`

4. **Redeploy Required**
   - After adding env vars, go to **Deployments** tab
   - Click latest deployment → **"⋯"** → **"Redeploy"**

### Method 2: Via Vercel CLI

```bash
# Install Vercel CLI (if not installed)
npm install -g vercel

# Login
vercel login

# Link project
cd frontend-admin
vercel link

# Add environment variables
vercel env add NEXT_PUBLIC_API_URL production
# When prompted, enter: https://signage-system-production-7.up.railway.app

vercel env add NEXT_PUBLIC_WS_URL production
# When prompted, enter: wss://signage-system-production-7.up.railway.app

vercel env add NEXT_PUBLIC_APP_NAME production
# When prompted, enter: S7S Digital Signage

vercel env add NEXT_PUBLIC_DEFAULT_LOCALE production
# When prompted, enter: id

# Deploy with new env vars
vercel --prod
```

---

## 🔍 Verify Environment Variables

### Check in Vercel Dashboard:
1. Settings → Environment Variables
2. Verify all 4 variables are present
3. Verify they are enabled for Production

### Check in Deployed App:
```javascript
// Open deployed site, then in Console (F12):
console.log(process.env.NEXT_PUBLIC_API_URL);
// Should output: https://signage-system-production-7.up.railway.app
```

**Or** check Network tab:
- F12 → Network tab
- Trigger any API call (e.g., refresh page after login)
- Check request URL - should start with `https://signage-system-production-7.up.railway.app`

---

## ⚠️ Common Issues

### Issue: API calls go to wrong URL

**Symptoms:**
- Network errors
- CORS errors
- Requests to `localhost:3001`

**Cause:** Environment variables not set in Vercel

**Fix:**
1. Verify env vars in Vercel dashboard (Settings → Environment Variables)
2. Redeploy after adding env vars
3. Hard refresh browser (Ctrl+Shift+R)

### Issue: Environment variables not taking effect

**Cause:** Need redeploy after changing env vars

**Fix:**
1. After changing any env var in Vercel
2. Go to Deployments → Redeploy
3. ✅ Uncheck "Use existing Build Cache"

### Issue: Some requests work, some don't

**Cause:** Mix of env vars from different sources

**Fix:**
1. Clear all env vars in Vercel
2. Re-add them one by one
3. Redeploy with clean cache

---

## 📝 Local Development vs Production

### Local (.env.local):
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
```
Used when running `npm run dev` locally

### Production (Vercel):
```env
NEXT_PUBLIC_API_URL=https://signage-system-production-7.up.railway.app
NEXT_PUBLIC_WS_URL=wss://signage-system-production-7.up.railway.app
```
Used when deployed on Vercel

**Note:** Vercel env vars override `.env.local` in production builds

---

## 🚀 After Setting Env Vars

**Complete Deployment Checklist:**

1. ✅ Set all 4 environment variables in Vercel
2. ✅ Redeploy (uncheck build cache)
3. ✅ Wait for deployment to be Ready
4. ✅ Promote to Production (if needed)
5. ✅ Clear browser cache (Ctrl+Shift+R)
6. ✅ Test login
7. ✅ Verify API calls go to Railway backend

---

## 🔗 Related Links

- **Vercel Env Vars Docs:** https://vercel.com/docs/environment-variables
- **Next.js Env Vars:** https://nextjs.org/docs/basic-features/environment-variables
- **Project Dashboard:** https://vercel.com/dashboard

---

**Current Status:**
- ✅ Code ready with auto-unwrap fix
- ⏳ Waiting for Vercel env vars setup (if not already done)
- ⏳ Waiting for Vercel redeploy

**Last Updated:** 2024-12-18
