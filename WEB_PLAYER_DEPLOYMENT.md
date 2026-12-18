# Web Player Deployment Guide

## 🎯 Overview

**Web Player** adalah aplikasi React yang digunakan untuk menampilkan konten digital signage di layar/TV.

**Tech Stack:**
- React 18
- TypeScript
- Vite
- Socket.IO Client (untuk real-time updates)

---

## 🚀 Deploy ke Vercel

### Step 1: Create New Vercel Project

1. **Go to Vercel Dashboard:**
   https://vercel.com/dashboard

2. **Click "Add New" → "Project"**

3. **Import Git Repository:**
   - Select: `boypabloz/Signage-System`
   - Click "Import"

4. **Configure Project:**
   ```
   Project Name: s7s-web-player (atau nama lain)
   Framework Preset: Vite
   Root Directory: web-player  ← PENTING!
   Build Command: npm run build
   Output Directory: dist
   Install Command: npm install
   ```

5. **Environment Variables:**
   Add these in "Environment Variables" section:
   
   ```
   VITE_API_URL = https://signage-system-production-7.up.railway.app
   VITE_WS_URL = https://signage-system-production-7.up.railway.app
   VITE_DEFAULT_LOCALE = id
   VITE_PLAYER_VERSION = 2.0.0
   VITE_DEFAULT_CLIENT_ID = DEFAULT
   ```

   **For all 3 environments:** Production, Preview, Development

6. **Click "Deploy"**

7. **Wait for deployment to finish** (~2-3 minutes)

---

## ✅ Verify Deployment

### Check Deployment:
1. Vercel will give you URL: `https://s7s-web-player.vercel.app` (or similar)
2. Open URL in browser
3. Should show player pairing screen

### Test Player:

#### Method 1: Pairing Code
1. Go to Admin CMS → **Screens** → **Add Screen**
2. Generate pairing code
3. Enter code in player pairing screen
4. Player should register and show "Connected"

#### Method 2: Direct URL with Screen Code
```
https://your-player-url.vercel.app?code=SCREEN_CODE
```

---

## 🔧 Configuration

### Environment Variables:

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `https://signage-system-production-7.up.railway.app` |
| `VITE_WS_URL` | WebSocket URL (same as API) | `https://signage-system-production-7.up.railway.app` |
| `VITE_DEFAULT_LOCALE` | Default language | `id` or `en` |
| `VITE_PLAYER_VERSION` | Player version | `2.0.0` |
| `VITE_DEFAULT_CLIENT_ID` | Default client ID | `DEFAULT` |

### Update Environment Variables:
1. Vercel Dashboard → Project → Settings → Environment Variables
2. Edit variable
3. Redeploy to apply changes

---

## 📱 Usage Scenarios

### Scenario 1: Display on TV/Monitor
1. Open player URL on browser (Chrome recommended)
2. Enter pairing code from Admin CMS
3. Press F11 for fullscreen
4. Player will show assigned layout/playlist

### Scenario 2: Multiple Displays
1. Deploy player once
2. Open same URL on multiple devices
3. Each device uses different pairing code
4. Each device shows different content based on CMS assignment

### Scenario 3: Offline Mode
- Player caches content
- Continues playing if connection drops
- Reconnects automatically when online

---

## 🐛 Troubleshooting

### Player shows "Connection Error"
**Cause:** Cannot connect to backend  
**Check:**
- Backend URL in env vars correct?
- Backend is online? (check Railway dashboard)
- CORS configured for player URL?

**Fix:**
1. Check `VITE_API_URL` in Vercel env vars
2. Verify backend CORS includes player domain
3. Check Railway logs for errors

### Pairing code not working
**Cause:** Code expired or invalid  
**Check:**
- Code generated recently? (expires in 10 minutes)
- Code entered correctly?
- Backend /pairing endpoint working?

**Fix:**
1. Generate new pairing code in CMS
2. Enter code within 10 minutes
3. Check backend logs for pairing errors

### Content not displaying
**Cause:** No layout assigned or layout empty  
**Check:**
- Screen has assigned layout in CMS?
- Layout has zones and media?
- Media files uploaded and accessible?

**Fix:**
1. Go to CMS → Screens → Edit screen
2. Assign a published layout
3. Verify layout has content in zones
4. Check media files are uploaded

### WebSocket not connecting
**Cause:** WS URL wrong or firewall blocking  
**Check:**
- `VITE_WS_URL` same as `VITE_API_URL`?
- Backend supports WebSocket?
- Network allows WebSocket connections?

**Fix:**
1. Update `VITE_WS_URL` in Vercel
2. Check Railway logs for WS errors
3. Test WS connection in browser console

---

## 🔄 Update Player

### Method 1: Auto-deploy (Git push)
1. Make changes to `web-player/` folder
2. Commit and push to GitHub
3. Vercel auto-deploys

### Method 2: Manual redeploy
1. Vercel Dashboard → Deployments
2. Click deployment → Redeploy
3. Optionally: Uncheck "Use existing Build Cache"

---

## 🌐 Multiple Player Deployments

You can deploy multiple player instances for different purposes:

### Example Setup:
```
Production:  s7s-player-prod.vercel.app   → For live displays
Staging:     s7s-player-staging.vercel.app → For testing
Development: s7s-player-dev.vercel.app    → For development
```

**How to:**
1. Create multiple Vercel projects
2. Each points to same repo, same `web-player` folder
3. Use different environment variables per project
4. Each has different domain

---

## 📊 Player URLs

After deployment, you'll have:

| Service | URL | Purpose |
|---------|-----|---------|
| **Admin CMS** | `signage-system-two.vercel.app` | Manage content, screens, layouts |
| **Web Player** | `s7s-web-player.vercel.app` | Display content on screens |
| **Backend API** | `signage-system-production-7.up.railway.app` | API server |

---

## 🎮 Testing Player

### Test Checklist:

- [ ] Player loads without errors
- [ ] Pairing screen shows
- [ ] Can enter pairing code
- [ ] Code validates successfully
- [ ] Player shows "Connected" status
- [ ] Assigned layout displays
- [ ] Media plays correctly
- [ ] Transitions work
- [ ] WebSocket receives updates
- [ ] Player responds to CMS changes
- [ ] Offline mode works
- [ ] Reconnects after network drop

---

## 🔐 Security Notes

### Player Security:
- Player doesn't store sensitive data
- Uses one-time pairing codes
- Backend validates all requests
- WebSocket authenticated per connection
- Content served from backend (not public URLs)

### Best Practices:
1. **Don't share pairing codes** - they're one-time use
2. **Use HTTPS** - Vercel provides this automatically
3. **Rotate screen codes** - if device lost/stolen
4. **Monitor active screens** - via CMS dashboard
5. **Set screen expiry** - auto-disable inactive screens

---

## 📝 Notes

- Player uses **single-page application (SPA)** architecture
- All routes handled client-side
- `vercel.json` redirects all requests to `index.html`
- Build output in `dist/` folder
- Vite dev server runs on port 3002 locally

---

## 🆘 Support

If player deployment fails:

1. **Check Build Logs:**
   - Vercel Dashboard → Deployments → Click deployment
   - View "Building" logs
   - Look for errors in npm install or build

2. **Common Issues:**
   - Root directory not set to `web-player`
   - Environment variables missing
   - Build command incorrect
   - TypeScript errors in code

3. **Get Help:**
   - Check Vercel documentation
   - Review player source code in `web-player/src`
   - Check backend logs if API errors

---

**Current Status:** ✅ Player ready for deployment  
**Next Step:** Create Vercel project for web-player  
**Expected Result:** Player accessible at Vercel URL, ready for pairing
