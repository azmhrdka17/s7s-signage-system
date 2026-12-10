# 🚀 Deployment Guide - S7S Digital Signage System

Panduan lengkap untuk deploy sistem ke production menggunakan **MySQL 8.0**.

---

## 📋 Prerequisites

- Node.js 18+ (LTS recommended)
- **MySQL 8.0+** (database utama)
- Nginx atau Apache (sebagai reverse proxy)
- SSL Certificate (untuk HTTPS)
- Domain atau IP Public
- PM2 (process manager)

---

## 🗄️ Database Setup (MySQL 8.0)

### 1. Install MySQL 8.0

**Windows:**
Download dari https://dev.mysql.com/downloads/mysql/

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install mysql-server
sudo mysql_secure_installation
```

**Linux (CentOS/RHEL):**
```bash
sudo yum install mysql-server
sudo systemctl start mysqld
sudo mysql_secure_installation
```

### 2. Create Database & User

```bash
sudo mysql -u root -p
```

```sql
CREATE DATABASE s7s_signage CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 's7s_user'@'localhost' IDENTIFIED BY 'your_strong_password_here';
GRANT ALL PRIVILEGES ON s7s_signage.* TO 's7s_user'@'localhost';
FLUSH PRIVILEGES;

-- Verify
SHOW DATABASES;
SELECT user, host FROM mysql.user WHERE user = 's7s_user';
EXIT;
```

### 3. Test Connection

```bash
mysql -u s7s_user -p s7s_signage
# Enter password
# If connected successfully, exit:
EXIT;
```

### 4. Update Backend Environment

Edit `backend/.env`:

```env
# Database Connection (MySQL 8.0)
DATABASE_URL="mysql://s7s_user:your_strong_password_here@localhost:3306/s7s_signage"

# Server Configuration
PORT=3001
NODE_ENV=production

# JWT Secrets (GENERATE NEW SECRETS FOR PRODUCTION!)
JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-this-in-production"

# CORS (ganti dengan domain production)
CORS_ORIGINS="https://admin.yourdomain.com,https://player.yourdomain.com,https://operator.yourdomain.com"

# Upload Configuration
MAX_FILE_SIZE=52428800  # 50MB in bytes
UPLOAD_DIR="./uploads"

# Admin Seed (untuk user pertama)
SEED_ADMIN_EMAIL="admin@yourdomain.com"
SEED_ADMIN_PASSWORD="ChangeThisPassword123!"
SEED_DEFAULT_TENANT_ID="DEFAULT"
SEED_DEFAULT_TENANT_NAME="Your Organization Name"
SEED_DEFAULT_TENANT_SLUG="your-org"
```

**⚠️ IMPORTANT:** Generate new JWT secrets for production:
```bash
# Generate random secrets
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 5. Run Database Migration

```bash
cd backend

# Install dependencies
npm install

# Run Prisma migrations
npx prisma generate
npx prisma migrate deploy

# Seed initial data (tenant, roles, permissions, admin user)
npx prisma db seed
```

**Verify seeding:**
```bash
mysql -u s7s_user -p s7s_signage
```
```sql
SELECT COUNT(*) FROM permissions;  -- Should return 23
SELECT COUNT(*) FROM roles;        -- Should return 4
SELECT COUNT(*) FROM users;        -- Should return 1
SELECT email, name FROM users;     -- Should show admin user
EXIT;
```

---

## 🏗️ Build for Production

### Backend

```bash
cd backend
npm install --production
npm run build
```

Output: `dist/` folder

### Frontend Admin

```bash
cd frontend-admin
npm install
npm run build
```

Output: `.next/` folder

### Web Player

```bash
cd web-player
npm install
npm run build
```

Output: `dist/` folder

---

## 🔧 Environment Configuration

### Backend (.env)

```env
# Database
DATABASE_URL="postgresql://s7s_user:password@localhost:5432/s7s_signage"

# Server
PORT=3001
NODE_ENV=production

# CORS (ganti dengan domain production)
ALLOWED_ORIGINS="https://yourdomain.com,https://player.yourdomain.com"

# Upload limit
MAX_FILE_SIZE=52428800  # 50MB in bytes
```

### Frontend Admin (.env.local)

```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

### Web Player (.env)

```env
VITE_API_URL=https://api.yourdomain.com
VITE_CLIENT_ID=PRAMITHA
```

---

## 🌐 Nginx Configuration

### Backend API Proxy

File: `/etc/nginx/sites-available/s7s-api`

```nginx
server {
    listen 80;
    server_name api.yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    # SSL Certificate
    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Backend API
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
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Static files (uploads)
    location /resources {
        alias /var/www/s7s/backend/uploads;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

### Frontend Admin

File: `/etc/nginx/sites-available/s7s-admin`

```nginx
server {
    listen 80;
    server_name admin.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name admin.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/admin.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/admin.yourdomain.com/privkey.pem;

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

### Web Player

File: `/etc/nginx/sites-available/s7s-player`

```nginx
server {
    listen 80;
    server_name player.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name player.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/player.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/player.yourdomain.com/privkey.pem;

    root /var/www/s7s/web-player/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

Enable sites:
```bash
sudo ln -s /etc/nginx/sites-available/s7s-api /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/s7s-admin /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/s7s-player /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 🔐 SSL Certificate (Let's Encrypt)

```bash
sudo apt install certbot python3-certbot-nginx

# Generate certificates
sudo certbot --nginx -d api.yourdomain.com
sudo certbot --nginx -d admin.yourdomain.com
sudo certbot --nginx -d player.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

---

## 🔄 Process Management (PM2)

### Install PM2

```bash
npm install -g pm2
```

### Backend

```bash
cd backend
pm2 start dist/main.js --name s7s-backend
pm2 save
pm2 startup
```

### Frontend Admin

```bash
cd frontend-admin
pm2 start npm --name s7s-admin -- start
pm2 save
```

### PM2 Ecosystem File

Create `ecosystem.config.js`:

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

Run:
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

---

## 📊 Monitoring & Logs

### PM2 Monitoring

```bash
# View status
pm2 status

# View logs
pm2 logs

# Monitor CPU & Memory
pm2 monit
```

### Nginx Logs

```bash
# Access logs
tail -f /var/log/nginx/access.log

# Error logs
tail -f /var/log/nginx/error.log
```

### Application Logs

```bash
# Backend logs
pm2 logs s7s-backend

# Admin logs
pm2 logs s7s-admin
```

---

## 🔒 Security Hardening

### 1. Update CORS in Backend

Edit `backend/src/main.ts`:

```typescript
app.enableCors({
  origin: [
    'https://admin.yourdomain.com',
    'https://player.yourdomain.com',
  ],
  credentials: true,
});
```

### 2. Add Rate Limiting

Install:
```bash
npm install @nestjs/throttler
```

Edit `backend/src/app.module.ts`:

```typescript
import { ThrottlerModule } from '@nestjs/throttler';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      ttl: 60,
      limit: 100,
    }),
    // ... other modules
  ],
})
```

### 3. Helmet for Security Headers

Install:
```bash
npm install helmet
```

Edit `backend/src/main.ts`:

```typescript
import helmet from 'helmet';

app.use(helmet());
```

### 4. File Upload Validation

Edit `backend/src/media/media.controller.ts`:

```typescript
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

fileFilter: (req, file, cb) => {
  if (file.size > MAX_FILE_SIZE) {
    return cb(new Error('File too large'), false);
  }
  // ... existing validation
}
```

---

## 🧪 Health Checks

### Add Health Endpoint

Install:
```bash
npm install @nestjs/terminus
```

Create `backend/src/health/health.controller.ts`:

```typescript
import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private db: PrismaHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.db.pingCheck('database'),
    ]);
  }
}
```

Test:
```bash
curl https://api.yourdomain.com/health
```

---

## 📦 Backup Strategy

### Database Backup (MySQL)

**Daily Backup Script:**

Create `/usr/local/bin/backup-s7s.sh`:
```bash
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/mysql"

# Create backup directory if not exists
mkdir -p $BACKUP_DIR

# Dump database
mysqldump -u s7s_user -p'your_password' s7s_signage > $BACKUP_DIR/s7s_db_$DATE.sql

# Compress backup
gzip $BACKUP_DIR/s7s_db_$DATE.sql

# Delete backups older than 7 days
find $BACKUP_DIR -name "s7s_db_*.sql.gz" -mtime +7 -delete

echo "Backup completed: s7s_db_$DATE.sql.gz"
```

Make executable:
```bash
chmod +x /usr/local/bin/backup-s7s.sh
```

**Add to Crontab:**
```bash
crontab -e
# Add this line (runs daily at 2 AM):
0 2 * * * /usr/local/bin/backup-s7s.sh >> /var/log/s7s-backup.log 2>&1
```

**Restore from Backup:**
```bash
# Decompress
gunzip /backups/mysql/s7s_db_20261209_020000.sql.gz

# Restore
mysql -u s7s_user -p s7s_signage < /backups/mysql/s7s_db_20261209_020000.sql
```

### Media Files Backup

```bash
# Rsync backup
rsync -avz /var/www/s7s/backend/uploads /backups/uploads_$(date +%Y%m%d)
```

---

## 🚨 Troubleshooting

### Port already in use
```bash
lsof -i :3001
kill -9 <PID>
```

### PM2 not starting
```bash
pm2 delete all
pm2 start ecosystem.config.js
```

### Database connection error
```bash
# Check MySQL status
sudo systemctl status mysql

# Check connection
mysql -u s7s_user -p s7s_signage

# Check MySQL error log
sudo tail -f /var/log/mysql/error.log

# Verify user privileges
mysql -u root -p
```
```sql
SHOW GRANTS FOR 's7s_user'@'localhost';
```

### Nginx 502 Bad Gateway
```bash
# Check backend is running
pm2 status

# Check Nginx error log
tail -f /var/log/nginx/error.log
```

---

## ✅ Deployment Checklist

- [ ] **MySQL 8.0** installed & configured
- [ ] Database created with UTF8MB4 character set
- [ ] Database user created with proper privileges
- [ ] Connection tested successfully
- [ ] Backend `.env` configured with correct DATABASE_URL
- [ ] **NEW JWT secrets generated** for production
- [ ] Database migrated (`npx prisma migrate deploy`)
- [ ] Database seeded (`npx prisma db seed`)
- [ ] Admin user created and tested
- [ ] Backend built & tested (`npm run build`)
- [ ] Frontend Admin built & tested
- [ ] Web Player built & tested
- [ ] Environment variables set for all services
- [ ] Nginx configured & tested
- [ ] SSL certificates installed (Let's Encrypt)
- [ ] PM2 configured & running
- [ ] CORS updated for production domains
- [ ] Security headers enabled (Helmet)
- [ ] Rate limiting configured
- [ ] File upload limits set (50MB)
- [ ] Health checks working (`/health` endpoint)
- [ ] Backup scripts scheduled (crontab)
- [ ] Monitoring setup (PM2 monit)
- [ ] Firewall configured (ufw/firewalld)
- [ ] DNS records updated (A records for subdomains)
- [ ] Upload directory writable (`chmod 755 uploads/`)
- [ ] Log rotation configured

---

## 🌍 Multi-Server Deployment

For high availability:

1. **Load Balancer** (Nginx/HAProxy) → Multiple Backend instances
2. **Database** → PostgreSQL with replication
3. **Media Storage** → Shared NFS or S3-compatible storage
4. **Redis** → For WebSocket scaling (Socket.io adapter)

---

**📞 Support:** Jika ada masalah deployment, check logs terlebih dahulu:
- `pm2 logs`
- `/var/log/nginx/error.log`
- Database logs
