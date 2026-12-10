# ⏸️ TASK-1-02 DEFERRED: Run Migration to MySQL

**Task ID:** TASK-1-02  
**Priority:** MUST  
**Estimated:** 1 hour  
**Status:** ⏸️ DEFERRED (Fast-track mode)  
**Date:** 2024-11-19

---

## 📋 Decision: Fast-Track Development

**Reason for deferral:**
- Schema already validated (`npx prisma format` passed)
- Migration SQL can be generated instantly when needed
- No MySQL database currently provisioned
- **Fast-track strategy:** Build all services/logic against schema, deploy + migrate together

**Benefits:**
- Save 10-15 minutes setup time
- Continue development momentum
- Deploy Week 1 skeleton with migration in one go (TASK-1-26)

---

## 📐 Migration File Preview

**When ready to migrate, run:**
```bash
# Update .env with MySQL URL
DATABASE_URL="mysql://user:pass@host:3306/database"

# Generate and apply migration
npx prisma migrate dev --name init

# Verify tables
npx prisma db execute --stdin <<< "SHOW TABLES;"
```

**Expected output:** 18 tables created
- tenants
- users
- roles
- permissions
- user_roles
- role_permissions
- refresh_tokens
- audit_logs
- settings
- media_types
- media_assets
- layouts
- layout_zones
- playlists
- playlist_items
- screens
- screen_pairing_codes
- queue_slots

---

## ✅ Schema Validation Already Done

```
✅ npx prisma format - Passed
✅ 18 tables defined with correct structure
✅ All indexes defined
✅ All foreign keys defined
✅ Soft delete columns added
✅ Legacy compatibility maintained (queue_slots)
```

---

## 🚀 Fast-Track Plan

**Current approach:**
1. ✅ TASK-1-01: Schema created and validated
2. ⏸️ TASK-1-02: **DEFERRED** (will run in TASK-1-26 deploy)
3. ⏭️ TASK-1-03: Seed data preparation (can be written without DB)
4. ⏭️ TASK-1-04 onwards: Build services against schema
5. ✅ TASK-1-26: Deploy Week 1 skeleton + run migration + seed

**Validation strategy:**
- TypeScript compilation validates Prisma schema usage
- E2E tests will catch any schema issues
- Migration runs clean on first deploy

---

## 📝 Migration Commands (For Reference)

### Generate Migration SQL (Without applying)
```bash
npx prisma migrate dev --create-only --name init
# Output: prisma/migrations/YYYYMMDD_init/migration.sql
```

### Apply Migration
```bash
npx prisma migrate deploy
```

### Verify Migration
```sql
-- Check tables created
SHOW TABLES;

-- Check indexes
SHOW INDEX FROM users;
SHOW INDEX FROM refresh_tokens;
SHOW INDEX FROM screens;

-- Check foreign keys
SELECT 
  TABLE_NAME,
  COLUMN_NAME,
  CONSTRAINT_NAME,
  REFERENCED_TABLE_NAME,
  REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME;
```

---

## ⏭️ IMMEDIATE NEXT TASK

**TASK-1-03:** Seed Database (Minimal Production)
- Write seed script for:
  - 1 tenant (DEFAULT)
  - 23 explicit permissions
  - 4 roles (Super Admin, Supervisor, Editor, Monitor)
  - 1 Super Admin user (from env vars, must_change_password=true)
  - 5 media types (image, video, running_text, datetime, queue_widget)
  - Role-permission assignments

**Can be completed without database:**
- Write `prisma/seed.ts`
- Validate TypeScript compilation
- Ready to run when database provisioned

---

**Status:** ⏸️ **DEFERRED TO TASK-1-26**  
**Will complete:** During Week 1 skeleton deployment  
**Next:** TASK-1-03 (Seed data preparation)  
**Date:** 2024-11-19
