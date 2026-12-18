# Quick Fix Guide - Common Issues

## 🔥 "t.filter is not a function" Error

**Cause:** Backend returns object `{data: [...]}`, frontend expects array directly

**Fix Applied:** Auto-unwrap in `src/lib/api.ts` (commit `40e2bf3`)

**If still occurring:**
```bash
# 1. Verify latest code is deployed
git log --oneline -1
# Should show: 0f13154 or later

# 2. Force Vercel redeploy
# Go to Vercel dashboard → Redeploy (uncheck build cache)

# 3. Clear browser cache
# Press Ctrl+Shift+R or run in Console:
localStorage.clear(); sessionStorage.clear(); location.reload();
```

---

## 🔐 401 Unauthorized / 404 Not Found

**Cause:** Token expired or invalid

**Quick Fix:**
```javascript
// In browser console (F12):
localStorage.clear();
sessionStorage.clear();
location.reload();
// Then login again
```

---

## 🚫 Vercel Not Auto-Deploying

**Cause:** Git integration not properly connected

**Current Workaround:**
1. Go to: https://vercel.com/dashboard
2. Select project: `signage-system-two`
3. Deployments tab → Click latest → "⋯" → Redeploy
4. ✅ Uncheck "Use existing Build Cache"

**Permanent Fix:**
1. Vercel → Project Settings → Git
2. Verify repository: `azmhrdka17/s7s-signage-system`
3. Production branch: `main`
4. If wrong → Disconnect → Reconnect

---

## 🗄️ Database Connection Issues

**Symptoms:** Backend errors, 500 responses, Prisma errors

**Check:**
```bash
# Test backend health
curl https://signage-system-production-7.up.railway.app/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@s7s.local","password":"ChangeMeNow123!"}'

# Should return access token
```

**If backend is down:**
1. Check Railway dashboard
2. Check Railway logs
3. Verify DATABASE_URL is set correctly

---

## 📦 Build Errors on Vercel

**Common causes:**

### TypeScript errors
```bash
# Test locally first:
cd frontend-admin
npm run build

# Fix any errors, then push
```

### Missing environment variable
Check `.env.local` and Vercel environment variables:
- `NEXT_PUBLIC_API_URL=https://signage-system-production-7.up.railway.app`

### Dependency issues
```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 🔄 Clear All Caches (Nuclear Option)

**When nothing else works:**

### Browser:
```javascript
// Console (F12):
localStorage.clear();
sessionStorage.clear();
caches.keys().then(keys => keys.forEach(key => caches.delete(key)));
location.reload();
```

### Vercel:
1. Settings → General → "Clear Build Cache"
2. Or: Redeploy with "Use existing Build Cache" unchecked

### Local:
```bash
cd frontend-admin
rm -rf .next node_modules
npm install
npm run dev
```

---

## 🧪 Test API Endpoints Directly

```bash
# Login
curl -X POST https://signage-system-production-7.up.railway.app/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@s7s.local","password":"ChangeMeNow123!"}'

# Get users (replace TOKEN with accessToken from login)
curl https://signage-system-production-7.up.railway.app/api/v1/users \
  -H "Authorization: Bearer TOKEN"

# Get settings
curl https://signage-system-production-7.up.railway.app/api/v1/settings \
  -H "Authorization: Bearer TOKEN"
```

---

## 📱 Check Deployment Status

### Vercel:
- Dashboard: https://vercel.com/dashboard
- Check: Latest deployment status (Building/Ready/Failed)
- Logs: Click deployment → View Function Logs

### Railway:
- Dashboard: https://railway.app/dashboard
- Check: Service status (Deploying/Active/Failed)
- Logs: Click service → View Logs

### Database:
- Railway → Select PostgreSQL service → Metrics tab
- Check: Connection count, queries, uptime

---

## 🎯 Verification Checklist

After any fix, verify these work:

```
✅ Can access frontend: https://signage-system-two.vercel.app
✅ Can login with admin@s7s.local
✅ Dashboard loads without errors
✅ Users page shows user list (no t.filter error)
✅ Settings page loads (no error)
✅ Can click "Buat Layout" (no 401/404)
✅ All menu items accessible
✅ Console shows no errors (F12 → Console)
```

---

## 🆘 Still Not Working?

**Gather this info:**

1. **Console Errors:**
   - F12 → Console tab
   - Screenshot all red errors

2. **Network Errors:**
   - F12 → Network tab
   - Find failed requests (red)
   - Click → Preview/Response tab
   - Screenshot

3. **Deployment Info:**
   - Vercel: Latest deployment commit hash
   - Vercel: Build logs if failed
   - Railway: Service status

4. **What You Tried:**
   - List of steps you already tried
   - Which error persists

**Then:** Provide screenshots and info for further debugging

---

## 📞 Important URLs

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | https://signage-system-two.vercel.app | User interface |
| Backend | https://signage-system-production-7.up.railway.app | API server |
| Swagger | https://signage-system-production-7.up.railway.app/api/docs | API documentation |
| Vercel Dashboard | https://vercel.com/dashboard | Frontend deployment |
| Railway Dashboard | https://railway.app/dashboard | Backend + DB management |
| Git Repo | https://github.com/azmhrdka17/s7s-signage-system | Source code |

---

**Last Updated:** 2024-12-18  
**Latest Commit:** `0f13154`
