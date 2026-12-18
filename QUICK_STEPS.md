# Quick Fix Steps

## Token sudah expired! Perlu login ulang.

### Step 1: Logout & Clear Everything
```javascript
// Open Console (F12), paste and run:
localStorage.clear();
sessionStorage.clear();
caches.keys().then(keys => keys.forEach(key => caches.delete(key)));
location.reload();
```

### Step 2: Login Ulang
```
Email: admin@s7s.local
Password: ChangeMeNow123!
```

### Step 3: Test Roles Page
Setelah login, buka `/cms/roles`

---

## If Still Error After Login:

The issue is `roles.data` is undefined because:
- Response might be erroring
- Need to add null checks

Let me add error handling...
