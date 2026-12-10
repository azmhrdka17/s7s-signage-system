# 🚀 S7S Digital Signage - Deployment Scripts Guide

Automated deployment scripts untuk mempermudah instalasi S7S Digital Signage di production server.

---

## 📋 Prerequisites

**Server Requirements:**
- Ubuntu 22.04 LTS (recommended)
- Minimal 2 CPU cores
- Minimal 4GB RAM
- Minimal 50GB storage
- Root/sudo access

**Domain Requirements:**
- 3 subdomain sudah di-pointing ke server IP:
  - `admin.yourdomain.com`
  - `player.yourdomain.com`
  - `api.yourdomain.com`

---

## 🎯 Quick Deployment (3 Steps)

### **Step 1: Upload Scripts ke Server**

```bash
# Di local machine (Windows)
scp deploy-setup.sh deploy-app.sh root@your-server-ip:/root/

# Atau upload via SFTP/FileZilla
```

### **Step 2: Run Server Setup Script**

```bash
# Di server (SSH)
cd /root
chmod +x deploy-setup.sh
sudo ./deploy-setup.sh
```

**Script ini akan:**
- ✅ Update system packages
- ✅ Install Node.js 18
- ✅ Install MySQL 8.0
- ✅ Install Nginx
- ✅ Install PM2
- ✅ Install Certbot (SSL)
- ✅ Create database & user
- ✅ Generate JWT secrets
- ✅ Create configuration files (.env)
- ✅ Create PM2 ecosystem config
- ✅ Create Nginx reverse proxy config
- ✅ Setup firewall (UFW)

**Input yang diminta:**
1. Domain name (e.g., `yourdomain.com`)
2. MySQL root password
3. MySQL s7s_user password
4. Email for SSL certificate

**Durasi:** ~10-15 menit

---

### **Step 3: Upload & Deploy Application**

```bash
# Di local machine (Windows)
# Upload project ke server
scp -r s7s-signage-system/* root@your-server-ip:/var/www/s7s-signage/

# Di server (SSH)
cd /root
chmod +x deploy-app.sh
sudo ./deploy-app.sh
```

**Script ini akan:**
- ✅ Install backend dependencies
- ✅ Build backend (NestJS)
- ✅ Run Prisma migrations
- ✅ Seed database
- ✅ Install frontend admin dependencies
- ✅ Build frontend admin (Next.js)
- ✅ Install web player dependencies
- ✅ Build web player (Vite + React)
- ✅ Start all services with PM2
- ✅ Setup SSL certificates (optional)
- ✅ Run health checks

**Durasi:** ~15-20 menit

---

## 📂 File Structure Setelah Deployment

```
/var/www/s7s-signage/
├── backend/
│   ├── dist/              # Compiled NestJS
│   ├── uploads/           # Media files
│   ├── prisma/
│   ├── .env              # Backend config (AUTO-GENERATED)
│   └── package.json
├── frontend-admin/
│   ├── .next/            # Built Next.js
│   ├── .env.local        # Frontend config (AUTO-GENERATED)
│   └── package.json
├── web-player/
│   ├── dist/             # Built Vite app
│   ├── .env.local        # Player config (AUTO-GENERATED)
│   └── package.json
├── logs/                  # PM2 logs
├── ecosystem.config.js    # PM2 config (AUTO-GENERATED)
└── ...
```

---

## 🔧 Manual Deployment (Step by Step)

Jika Anda ingin deploy manual tanpa script:

### **1. Upload Project**
```bash
scp -r s7s-signage-system/* root@server:/var/www/s7s-signage/
```

### **2. Install Backend**
```bash
cd /var/www/s7s-signage/backend
npm ci --omit=dev
npx prisma generate
npm run build
npx prisma db push
npx prisma db seed
```

### **3. Install Frontend Admin**
```bash
cd /var/www/s7s-signage/frontend-admin
npm ci
npm run build
```

### **4. Install Web Player**
```bash
cd /var/www/s7s-signage/web-player
npm ci
npm run build
```

### **5. Start with PM2**
```bash
cd /var/www/s7s-signage
pm2 start ecosystem.config.js
pm2 save
```

### **6. Setup SSL**
```bash
certbot --nginx -d admin.domain.com -d player.domain.com -d api.domain.com
```

---

## 🔐 Security Checklist

Setelah deployment, pastikan:

- [ ] MySQL root password sudah di-set
- [ ] MySQL s7s_user password strong
- [ ] JWT secrets generated (64 chars)
- [ ] UFW firewall enabled (port 22, 80, 443)
- [ ] SSL certificates installed
- [ ] Default admin password sudah diganti
- [ ] Default operator password sudah diganti
- [ ] File `.env` tidak ter-commit ke git
- [ ] Folder `uploads/` writable oleh aplikasi

---

## 📊 Service Management

### **PM2 Commands**

```bash
# View all services
pm2 status

# View logs (all)
pm2 logs

# View specific service logs
pm2 logs s7s-backend
pm2 logs s7s-frontend
pm2 logs s7s-player

# Restart services
pm2 restart s7s-backend
pm2 restart s7s-frontend
pm2 restart s7s-player
pm2 restart all

# Stop services
pm2 stop all

# Delete services
pm2 delete all

# Monitor CPU/Memory
pm2 monit

# Show detailed info
pm2 show s7s-backend
```

---

## 🌐 Nginx Management

```bash
# Test configuration
nginx -t

# Reload configuration
systemctl reload nginx

# Restart nginx
systemctl restart nginx

# Check status
systemctl status nginx

# View error logs
tail -f /var/log/nginx/error.log

# View access logs
tail -f /var/log/nginx/access.log
```

---

## 🗄️ Database Management

```bash
# Connect to database
mysql -u s7s_user -p s7s_signage

# Backup database
mysqldump -u s7s_user -p s7s_signage > backup_$(date +%Y%m%d).sql

# Restore database
mysql -u s7s_user -p s7s_signage < backup_20240101.sql

# View tables
mysql -u s7s_user -p s7s_signage -e "SHOW TABLES;"

# View users count
mysql -u s7s_user -p s7s_signage -e "SELECT COUNT(*) FROM users;"
```

---

## 🔐 SSL Certificate Management

```bash
# View certificates
certbot certificates

# Renew certificates (manual)
certbot renew

# Test renewal
certbot renew --dry-run

# View auto-renewal timer
systemctl status certbot.timer

# Force renewal for specific domain
certbot renew --cert-name admin.yourdomain.com --force-renewal
```

**Auto-renewal:**
Certbot automatically renews certificates via systemd timer (runs twice daily).

---

## 🐛 Troubleshooting

### **Backend tidak start**

```bash
# Check logs
pm2 logs s7s-backend --lines 100

# Check if port 3001 available
netstat -tulpn | grep 3001

# Restart backend
pm2 restart s7s-backend
```

**Common issues:**
- Database connection failed → Check `.env` DATABASE_URL
- Port already in use → Kill process: `kill -9 $(lsof -ti:3001)`
- Prisma client not generated → Run: `npx prisma generate`

---

### **Frontend tidak accessible**

```bash
# Check logs
pm2 logs s7s-frontend --lines 100

# Check Nginx config
nginx -t

# Check if port 3000 available
netstat -tulpn | grep 3000

# Restart frontend
pm2 restart s7s-frontend

# Reload nginx
systemctl reload nginx
```

---

### **Database connection error**

```bash
# Check MySQL status
systemctl status mysql

# Start MySQL
systemctl start mysql

# Check if database exists
mysql -u s7s_user -p -e "SHOW DATABASES;"

# Test connection
mysql -u s7s_user -p s7s_signage -e "SELECT 1;"
```

---

### **SSL certificate error**

```bash
# Check certificates
certbot certificates

# Check domain DNS
dig admin.yourdomain.com

# Renew manually
certbot renew --force-renewal

# Check Nginx SSL config
cat /etc/nginx/sites-enabled/admin.yourdomain.com | grep ssl
```

---

### **High Memory Usage**

```bash
# Check PM2 memory
pm2 monit

# Restart service with high memory
pm2 restart s7s-backend

# Set max memory restart (500MB)
pm2 restart s7s-backend --max-memory-restart 500M
```

---

### **WebSocket connection failed**

**Symptoms:** Real-time updates tidak jalan

**Solutions:**
1. Check Nginx WebSocket config:
   ```nginx
   proxy_set_header Upgrade $http_upgrade;
   proxy_set_header Connection 'upgrade';
   proxy_read_timeout 86400;
   ```

2. Check backend WebSocket:
   ```bash
   pm2 logs s7s-backend | grep -i websocket
   ```

3. Test WebSocket connection:
   ```bash
   curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" \
   https://api.yourdomain.com/socket.io/
   ```

---

## 🔄 Update Deployment

Untuk update aplikasi setelah deployment:

```bash
# 1. Stop services
pm2 stop all

# 2. Pull latest code (if using git)
cd /var/www/s7s-signage
git pull

# 3. Update backend
cd backend
npm install
npx prisma generate
npm run build
npx prisma db push

# 4. Update frontend admin
cd ../frontend-admin
npm install
npm run build

# 5. Update web player
cd ../web-player
npm install
npm run build

# 6. Restart services
cd ..
pm2 restart all

# 7. Check status
pm2 status
```

---

## 📈 Monitoring

### **System Resources**

```bash
# CPU & Memory
htop

# Disk usage
df -h

# Check specific directory size
du -sh /var/www/s7s-signage/backend/uploads

# Network connections
netstat -tulpn | grep LISTEN
```

### **Application Logs**

```bash
# PM2 logs (all)
pm2 logs --lines 100

# Backend logs
pm2 logs s7s-backend --lines 50

# Frontend logs
pm2 logs s7s-frontend --lines 50

# Player logs
pm2 logs s7s-player --lines 50

# Real-time monitoring
pm2 logs --raw
```

### **Nginx Logs**

```bash
# Access logs
tail -f /var/log/nginx/access.log

# Error logs
tail -f /var/log/nginx/error.log

# Search for errors
grep "error" /var/log/nginx/error.log | tail -20
```

---

## 🔄 Backup Strategy

### **Database Backup (Automated)**

Create cron job for daily backup:

```bash
# Edit crontab
crontab -e

# Add this line (daily at 2 AM)
0 2 * * * mysqldump -u s7s_user -pYOUR_PASSWORD s7s_signage > /backups/db/s7s_$(date +\%Y\%m\%d).sql

# Create backup directory
mkdir -p /backups/db

# Keep only last 7 days
find /backups/db -name "s7s_*.sql" -mtime +7 -delete
```

### **Media Files Backup**

```bash
# Backup uploads folder
tar -czf /backups/uploads/uploads_$(date +%Y%m%d).tar.gz \
  /var/www/s7s-signage/backend/uploads

# Restore
tar -xzf /backups/uploads/uploads_20240101.tar.gz \
  -C /var/www/s7s-signage/backend/
```

---

## 🎯 Performance Optimization

### **PM2 Cluster Mode**

Backend already uses cluster mode (2 instances). Adjust based on CPU cores:

```javascript
// ecosystem.config.js
instances: 'max',  // Use all CPU cores
// or
instances: 4,      // Specific number
```

### **Nginx Caching**

Add to Nginx config for static assets:

```nginx
location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

### **Database Optimization**

```sql
-- Add indexes for frequently queried fields
ALTER TABLE media_assets ADD INDEX idx_tenant (tenantId);
ALTER TABLE playlists ADD INDEX idx_tenant (tenantId);
ALTER TABLE screens ADD INDEX idx_pairing (pairingCode);
```

---

## 📞 Support & Contact

Jika mengalami masalah:

1. **Check documentation:** Baca `DEPLOYMENT.md` dan `USER_MANUAL.md`
2. **Check logs:** `pm2 logs` untuk melihat error messages
3. **Check services:** `pm2 status` dan `systemctl status nginx`
4. **Check resources:** `htop` untuk CPU/Memory usage

---

## ✅ Post-Deployment Checklist

Setelah deployment selesai:

- [ ] Semua services running (pm2 status)
- [ ] SSL certificates installed (https://)
- [ ] Admin panel accessible
- [ ] Player accessible
- [ ] API responding
- [ ] WebSocket connected
- [ ] Database seeded
- [ ] Default passwords changed
- [ ] Firewall configured
- [ ] Backup cron job created
- [ ] Monitoring setup
- [ ] Documentation reviewed
- [ ] Team onboarded

---

## 🎉 Success!

Your S7S Digital Signage system is now live!

**Access URLs:**
- Admin Panel: `https://admin.yourdomain.com`
- Web Player: `https://player.yourdomain.com`
- API Backend: `https://api.yourdomain.com`

**Default Login:**
- Admin: `admin@example.com` / `admin123`
- Operator: `operator@example.com` / `operator123`

**⚠️ Remember to change default passwords immediately!**

---

**Last Updated:** November 16, 2026
