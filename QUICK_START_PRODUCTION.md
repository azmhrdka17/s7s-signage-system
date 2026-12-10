# 🚀 Quick Start Guide - Production Deployment

Panduan cepat deploy S7S Digital Signage System ke server production dalam **30 menit**.

---

## 📋 Assumptions

- Server Ubuntu 22.04 LTS / 20.04 LTS
- Root atau sudo access
- Domain sudah pointing ke server IP
- Minimal 2GB RAM, 2 CPU cores, 20GB storage

---

## ⚡ Quick Install (Copy-Paste Commands)

### 1. Install Dependencies (5 menit)

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18 LTS
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install MySQL 8.0
sudo apt install -y mysql-server

# Install Nginx
sudo apt install -y nginx

# Install PM2
sudo npm install -g pm2

# Install Certbot for SSL
sudo apt install -y certbot python3-certbot-nginx

# Verify installations
node --version  # Should be v18.x.x
npm --version
mysql --version
nginx -v
pm2 --version
```

### 2. Configure MySQL (3 menit)

```bash
# Secure MySQL installation
sudo mysql_secure_installation
# Answer: Y, 2 (MEDIUM), [your-password], Y, Y, Y, Y

# Create database and user
sudo mysql -e "CREATE DATABASE s7s_signage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
sudo mysql -e "CREATE USER 's7s_user'@'localhost' IDENTIFIED BY 'YourStrongPassword123!';"
sudo mysql -e "GRANT ALL PRIVILEGES ON s7s_signage.* TO 's7s_user'@'localhost';"
sudo mysql -e "FLUSH PRIVILEGES;"

# Verify
sudo mysql -e "SHOW DATABASES;" | grep s7s_signage
```

### 3. Clone & Setup Project (5 menit)

```bash
# Create directory
sudo mkdir -p /var/www/s7s
sudo chown -R $USER:$USER /var/www/s7s
cd /var/www/s7s

# Clone repository (ganti dengan repo URL Anda)
git clone https://github.com/yourusername/s7s-signage-system.git .

# Or upload via SCP/SFTP if from local:
# scp -r s7s-signage-system/* user@server:/var/www/s7s/
```

### 4. Configure Backend (5 menit)

```bash
cd /var/www/s7s/backend

# Copy and edit environment file
cp .env.example .env
nano .env
```

**Edit `.env`:**
```env
DATABASE_URL="mysql://s7s_user:YourStrongPassword123!@localhost:3306/s7s_signage"
PORT=3001
NODE_ENV=production

# Generate these secrets:
JWT_SECRET="[paste output from: openssl rand -hex 64]"
JWT_REFRESH_SECRET="[paste output from: openssl rand -hex 64]"

CORS_ORIGINS="https://admin.yourdomain.com,https://player.yourdomain.com"

SEED_ADMIN_EMAIL="admin@yourdomain.com"
SEED_ADMIN_PASSWORD="AdminPass123!"
SEED_DEFAULT_TENANT_NAME="My Organization"
```

**Generate secrets:**
```bash
openssl rand -hex 64  # Copy to JWT_SECRET
openssl rand -hex 64  # Copy to JWT_REFRESH_SECRET
```

**Install & Build:**
```bash
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run build
```

**Test locally:**
```bash
npm run start:prod
# Open another terminal and test:
curl http://localhost:3001/health
# Should return {"status":"ok","info":{"database":{"status":"up"}}}
# Press Ctrl+C to stop
```

### 5. Configure Frontend Admin (3 menit)

```bash
cd /var/www/s7s/frontend-admin

# Create .env.local
nano .env.local
```

**Add:**
```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

**Install & Build:**
```bash
npm install
npm run build
```

### 6. Configure Web Player (3 menit)

```bash
cd /var/www/s7s/web-player

# Create .env
nano .env
```

**Add:**
```env
VITE_API_URL=https://api.yourdomain.com
```

**Install & Build:**
```bash
npm install
npm run build
```

### 7. Setup PM2 (2 menit)

```bash
cd /var/www/s7s

# Create PM2 config
nano ecosystem.config.js
```

**Paste:**
```javascript
module.exports = {
  apps: [
    {
      name: 's7s-backend',
      cwd: './backend',
      script: 'dist/main.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      }
    },
    {
      name: 's7s-admin',
      cwd: './frontend-admin',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: 1,
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
```

**Start services:**
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
# Copy and run the command PM2 outputs
```

**Check status:**
```bash
pm2 status
pm2 logs
```

### 8. Configure Nginx (5 menit)

**Backend API:**
```bash
sudo nano /etc/nginx/sites-available/s7s-api
```

**Paste:**
```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket
    location /socket.io/ {
        proxy_pass http://localhost:3001/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

**Frontend Admin:**
```bash
sudo nano /etc/nginx/sites-available/s7s-admin
```

**Paste:**
```nginx
server {
    listen 80;
    server_name admin.yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

**Web Player:**
```bash
sudo nano /etc/nginx/sites-available/s7s-player
```

**Paste:**
```nginx
server {
    listen 80;
    server_name player.yourdomain.com;

    root /var/www/s7s/web-player/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

**Enable sites:**
```bash
sudo ln -s /etc/nginx/sites-available/s7s-api /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/s7s-admin /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/s7s-player /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

### 9. Install SSL Certificates (2 menit)

```bash
# Get certificates
sudo certbot --nginx -d api.yourdomain.com
sudo certbot --nginx -d admin.yourdomain.com
sudo certbot --nginx -d player.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

### 10. Configure Firewall (2 menit)

```bash
# Allow SSH, HTTP, HTTPS
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable

# Check status
sudo ufw status
```

---

## ✅ Verification Checklist

After deployment, verify everything works:

```bash
# 1. Check PM2 services
pm2 status
# All should show "online"

# 2. Check Nginx
sudo systemctl status nginx
# Should be active (running)

# 3. Test API
curl https://api.yourdomain.com/health
# Should return {"status":"ok"...}

# 4. Test Admin Panel
curl -I https://admin.yourdomain.com
# Should return 200 OK

# 5. Test Player
curl -I https://player.yourdomain.com
# Should return 200 OK

# 6. Check MySQL
sudo mysql -u s7s_user -p s7s_signage -e "SELECT COUNT(*) FROM users;"
# Should return 1 (admin user)

# 7. Check logs
pm2 logs s7s-backend --lines 50
# Should show no errors
```

---

## 🌐 Access URLs

After successful deployment:

| Service | URL | Credentials |
|---------|-----|-------------|
| **Admin Panel** | https://admin.yourdomain.com | Email: admin@yourdomain.com<br>Password: AdminPass123! |
| **API Docs** | https://api.yourdomain.com/api | - |
| **Health Check** | https://api.yourdomain.com/health | - |
| **Web Player** | https://player.yourdomain.com | No login required |

---

## 🔧 Post-Deployment Tasks

### 1. Change Admin Password
```bash
# Login to admin panel
# Go to Profile → Change Password
# Set a strong password
```

### 2. Create Additional Users
```bash
# Admin Panel → Users → Add User
# Assign appropriate roles
```

### 3. Upload Media
```bash
# Admin Panel → Media Library → Upload
# Upload images, videos for testing
```

### 4. Create First Layout
```bash
# Admin Panel → Layouts → Create Layout
# Add zones, assign content
# Publish layout
```

### 5. Pair First Screen
```bash
# Admin Panel → Screens → Generate Pairing Code
# Open Web Player on display device
# Enter pairing code
```

### 6. Setup Monitoring
```bash
# Install monitoring dashboard
pm2 install pm2-server-monit

# View monitoring
pm2 monit
```

### 7. Setup Backups
```bash
# Create backup script
sudo nano /usr/local/bin/backup-s7s.sh
```

**Paste:**
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/s7s"
mkdir -p $BACKUP_DIR

# Backup database
mysqldump -u s7s_user -p'YourStrongPassword123!' s7s_signage | gzip > $BACKUP_DIR/db_$DATE.sql.gz

# Backup uploads
tar -czf $BACKUP_DIR/uploads_$DATE.tar.gz /var/www/s7s/backend/uploads

# Delete old backups (keep 7 days)
find $BACKUP_DIR -name "*.gz" -mtime +7 -delete

echo "Backup completed: $DATE"
```

```bash
sudo chmod +x /usr/local/bin/backup-s7s.sh

# Add to crontab (daily at 2 AM)
(crontab -l 2>/dev/null; echo "0 2 * * * /usr/local/bin/backup-s7s.sh >> /var/log/s7s-backup.log 2>&1") | crontab -
```

---

## 🚨 Troubleshooting

### Backend not starting
```bash
# Check logs
pm2 logs s7s-backend --err

# Check database connection
mysql -u s7s_user -p s7s_signage

# Restart
pm2 restart s7s-backend
```

### Frontend not accessible
```bash
# Check Nginx config
sudo nginx -t

# Check Nginx logs
sudo tail -f /var/log/nginx/error.log

# Reload Nginx
sudo systemctl reload nginx
```

### SSL certificate issues
```bash
# Check certificate
sudo certbot certificates

# Renew manually
sudo certbot renew

# Check Nginx SSL config
sudo nano /etc/nginx/sites-available/s7s-api
```

### High memory usage
```bash
# Check PM2 memory
pm2 list

# Restart services
pm2 restart all

# Reduce instances if needed
pm2 scale s7s-backend 1
```

---

## 📊 Monitoring Commands

```bash
# System resources
htop

# PM2 monitoring
pm2 monit

# Nginx status
sudo systemctl status nginx

# MySQL status
sudo systemctl status mysql

# Disk usage
df -h

# Check logs
pm2 logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/mysql/error.log
```

---

## 🔄 Update Deployment

When you have code updates:

```bash
cd /var/www/s7s

# Pull latest code
git pull origin main

# Backend updates
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
pm2 restart s7s-backend

# Frontend updates
cd ../frontend-admin
npm install
npm run build
pm2 restart s7s-admin

# Web player updates
cd ../web-player
npm install
npm run build
# No restart needed (static files)

# Check status
pm2 status
pm2 logs --lines 100
```

---

## 📞 Support

If you encounter issues:

1. **Check logs first:**
   ```bash
   pm2 logs
   sudo tail -f /var/log/nginx/error.log
   ```

2. **Verify services:**
   ```bash
   pm2 status
   sudo systemctl status nginx
   sudo systemctl status mysql
   ```

3. **Test connectivity:**
   ```bash
   curl http://localhost:3001/health
   curl http://localhost:3000
   ```

4. **Database check:**
   ```bash
   mysql -u s7s_user -p s7s_signage
   ```

---

## ✅ Success Indicators

Deployment is successful when:

- ✅ PM2 shows all services as "online"
- ✅ Nginx running without errors
- ✅ MySQL accessible
- ✅ API health check returns `{"status":"ok"}`
- ✅ Admin panel loads successfully
- ✅ Can login with admin credentials
- ✅ Web player displays correctly
- ✅ SSL certificates valid (green padlock in browser)
- ✅ No errors in logs

---

**🎉 Congratulations!** Your S7S Digital Signage System is now live in production!

**Next steps:**
1. Login to admin panel
2. Change default admin password
3. Create users, roles, and permissions
4. Upload media assets
5. Create layouts and assign to screens
6. Pair screens with pairing codes
7. Monitor system performance

**Estimated total time:** 30-40 minutes for experienced users, 1-2 hours for first-time deployers.
