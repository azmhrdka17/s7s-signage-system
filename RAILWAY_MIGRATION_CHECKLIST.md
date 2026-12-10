# ✅ Railway Database Migration: PostgreSQL → MySQL

**Current Status:** Schema already uses MySQL in code  
**Need to check:** Railway database type

---

## 🔍 Step 1: Check Current Railway Database

### **A. Open Railway Dashboard**

1. Go to https://railway.app/dashboard
2. Click project **"shimmering-cat"**
3. Look at services:
   - Should see **Backend** service
   - Check database service name:
     - If says **"PostgreSQL"** → Need to migrate ⚠️
     - If says **"MySQL"** → Already correct ✅

---

## 🔄 Option A: If Currently PostgreSQL (Need Migration)

### **Why Migrate?**
Code schema (`schema.prisma`) already uses MySQL. PostgreSQL and MySQL have differences:
- MySQL: Uses `@db.VarChar()`, `@db.Text`, different data types
- PostgreSQL: Uses different syntax and types

**Result if mismatch:** Prisma errors, deployment failures

---

### **Migration Steps (15 minutes):**

#### **1. Backup Existing Data (5 min)**

```bash
# Install Railway CLI (if not installed)
npm install -g @railway/cli

# Login
railway login

# Link to your project
cd c:\s7s-signage-system\backend
railway link

# Backup current database
railway run pg_dump > backup_postgresql_$(date +%Y%m%d).sql
```

**Save this file!** You can restore later if needed.

---

#### **2. Add MySQL Database (3 min)**

**In Railway Dashboard:**

1. Click **"+ New"** button
2. Select **"Database"**
3. Choose **"Add MySQL"**
4. Wait for provisioning (~1 minute)
5. Railway will auto-create `DATABASE_URL` variable

---

#### **3. Remove Old PostgreSQL DATABASE_URL (2 min)**

**In Railway Dashboard:**

1. Go to **Variables** tab
2. Find the old `DATABASE_URL` (starts with `postgresql://`)
3. Click **"Remove"** (or comment out)
4. Keep only the new `DATABASE_URL` (starts with `mysql://`)

---

#### **4. Redeploy Backend (5 min)**

**Update `backend/railway.json`:**

```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS",
    "buildCommand": "npm install && npx prisma generate && npm run build"
  },
  "deploy": {
    "startCommand": "npx prisma db push && npx prisma db seed && npm run start:prod",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

**Important:** `npx prisma db push` will create tables in new MySQL database.

**Push to GitHub:**
```bash
git add backend/railway.json
git commit -m "Update Railway config for MySQL"
git push origin main
```

Railway will auto-detect and redeploy.

---

#### **5. Verify Migration (2 min)**

**Check logs:**
```bash
railway logs
```

**Look for:**
- ✅ `Prisma schema loaded from prisma/schema.prisma`
- ✅ `Database synchronized successfully`
- ✅ `Seed data inserted`
- ✅ `Application started on port 3001`

**Test API:**
```bash
curl https://your-backend.railway.app/api/health
# Expected: {"status":"ok","database":"connected"}
```

---

#### **6. Migrate Data (Optional - if you have important data)**

**If you need to keep old data from PostgreSQL:**

```bash
# Export data from old PostgreSQL
railway run pg_dump --data-only > data_only.sql

# Convert PostgreSQL dump to MySQL format (manual or use tool)
# Then import to new MySQL:
railway run mysql < data_converted.sql
```

**Note:** Data conversion is complex. For fresh start, skip this step.

---

#### **7. Delete Old PostgreSQL (After verification)**

**After confirming MySQL works:**

1. Railway Dashboard → PostgreSQL service
2. Settings → **Delete Service**
3. Confirm deletion

**This will free up resources and reduce costs.**

---

## ✅ Option B: If Already MySQL (No Migration Needed)

### **Just Update Deployment:**

#### **1. Check Variables**

Railway Dashboard → shimmering-cat → Variables:

Ensure you have:
```env
DATABASE_URL=mysql://root:PASSWORD@mysql.railway.internal:3306/railway
PORT=3001
NODE_ENV=production
JWT_SECRET=[your-secret]
JWT_REFRESH_SECRET=[your-secret]
CORS_ORIGINS=https://your-frontend.vercel.app,https://your-player.vercel.app
MAX_FILE_SIZE=100000000
UPLOAD_DIR=./uploads
```

---

#### **2. Create/Update railway.json**

Ensure `backend/railway.json` exists:

```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS",
    "buildCommand": "npm install && npx prisma generate && npm run build"
  },
  "deploy": {
    "startCommand": "npx prisma db push && npm run start:prod",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

**Note:** Removed `npx prisma db seed` since database already has data.

---

#### **3. Update Code and Push**

```bash
cd c:\s7s-signage-system

# Check status
git status

# Add all changes
git add .

# Commit
git commit -m "Update: Complete CMS with MySQL schema"

# Push
git push origin main
```

Railway will auto-detect and redeploy.

---

#### **4. Watch Deployment**

Railway Dashboard → Deployments → Check logs:

```bash
# Or via CLI
railway logs
```

Look for successful deployment:
- ✅ Build completed
- ✅ Prisma schema synchronized
- ✅ Application started

---

#### **5. Test Everything**

**Backend health:**
```bash
curl https://your-backend.railway.app/api/health
```

**Frontend login:**
1. Open `https://your-frontend.vercel.app`
2. Login with credentials
3. Check new features work

---

## 🎯 Quick Decision Tree

```
Check Railway Database Type
    ↓
Is it PostgreSQL?
    ├─ YES → Follow "Option A: Migration" (15 min)
    │        1. Backup data
    │        2. Add MySQL
    │        3. Remove old DATABASE_URL
    │        4. Redeploy
    │        5. Verify
    │        6. Delete PostgreSQL
    │
    └─ NO (Already MySQL) → Follow "Option B: Update" (10 min)
             1. Check variables
             2. Update railway.json
             3. Push code
             4. Verify
```

---

## 🔍 How to Check Database Type in Railway

**Method 1: Via Dashboard**
1. Railway Dashboard → Your Project
2. Look at service cards
3. Database service will show:
   - "PostgreSQL" icon (elephant) = PostgreSQL
   - "MySQL" icon (dolphin) = MySQL

**Method 2: Via Variables**
1. Go to Variables tab
2. Check `DATABASE_URL` value:
   - Starts with `postgresql://` = PostgreSQL
   - Starts with `mysql://` = MySQL

**Method 3: Via CLI**
```bash
railway variables | grep DATABASE_URL
# Check the protocol (postgresql:// or mysql://)
```

---

## ⚠️ Important Notes

### **If PostgreSQL:**
- **Must migrate** to MySQL (schema mismatch will cause errors)
- **Fresh start recommended** (seed new data) unless you have critical production data
- **Migration time:** ~15 minutes
- **Downtime:** ~5 minutes during migration

### **If MySQL:**
- **No migration needed** ✅
- Just update code and redeploy
- **Zero downtime**

---

## 📊 Cost Impact

**Before (PostgreSQL):**
- PostgreSQL service: ~$5-10/month usage

**After (MySQL):**
- MySQL service: ~$5-10/month usage
- **Same cost**, but correct database for schema

**Deleting old PostgreSQL saves:**
- $5-10/month if running both simultaneously

---

## 🐛 Troubleshooting

### **Error: Schema validation failed**

**Cause:** Prisma schema doesn't match database type

**Solution:**
1. Check `schema.prisma` → Should be `provider = "mysql"`
2. Check Railway `DATABASE_URL` → Should start with `mysql://`
3. Regenerate Prisma client:
   ```bash
   railway run npx prisma generate
   ```

---

### **Error: Can't reach database server**

**Cause:** DATABASE_URL not set or incorrect

**Solution:**
1. Railway Dashboard → Variables
2. Check `DATABASE_URL` exists
3. Should be: `mysql://root:PASSWORD@mysql.railway.internal:3306/railway`

---

### **Error: Table doesn't exist**

**Cause:** Migration not run

**Solution:**
```bash
railway run npx prisma db push
railway run npx prisma db seed
```

---

### **Error: Seed data already exists**

**Not an error!** This means database already has data.

**Solution:** Skip seed command. Update `railway.json`:
```json
"startCommand": "npx prisma db push && npm run start:prod"
```

---

## ✅ Post-Migration Checklist

After migration/update:

- [ ] Railway database is MySQL (not PostgreSQL)
- [ ] `DATABASE_URL` starts with `mysql://`
- [ ] Backend deployed successfully
- [ ] Health check returns OK
- [ ] Frontend can connect to backend
- [ ] Login works
- [ ] New CMS features accessible (Media, Layouts, Playlists)
- [ ] WebSocket connected on player
- [ ] No console errors
- [ ] Old PostgreSQL deleted (if migrated)

---

## 📞 Need Help?

**If stuck, provide:**
1. Screenshot of Railway services
2. `DATABASE_URL` protocol (postgresql:// or mysql://)
3. Deployment logs (last 50 lines)
4. Any error messages

---

**Last Updated:** November 16, 2026  
**Version:** 1.0.0  
**Migration Time:** 15 minutes (PostgreSQL) or 10 minutes (already MySQL)
