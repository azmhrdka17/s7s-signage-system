#!/bin/bash

################################################################################
# S7S Digital Signage - Automated Deployment Script
# Ubuntu 22.04 LTS
################################################################################

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="s7s-signage"
PROJECT_DIR="/var/www/s7s-signage"
DB_NAME="s7s_signage"
DB_USER="s7s_user"
NODE_VERSION="18"

echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   S7S Digital Signage - Deployment Setup Script       ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

# Function to print step
print_step() {
    echo -e "\n${GREEN}[STEP $1]${NC} $2"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
}

# Function to print success
print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

# Function to print warning
print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Function to print error
print_error() {
    echo -e "${RED}✗${NC} $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    print_error "Please run as root (use sudo)"
    exit 1
fi

# Collect configuration
print_step "1" "Configuration Setup"
echo ""
read -p "Enter your domain (e.g., yourdomain.com): " DOMAIN
read -p "Enter MySQL root password: " -s MYSQL_ROOT_PASS
echo ""
read -p "Enter MySQL s7s_user password: " -s MYSQL_USER_PASS
echo ""
read -p "Enter email for SSL certificate: " SSL_EMAIL
echo ""

ADMIN_DOMAIN="admin.${DOMAIN}"
PLAYER_DOMAIN="player.${DOMAIN}"
API_DOMAIN="api.${DOMAIN}"

print_success "Configuration saved"
echo "  - Admin:  https://${ADMIN_DOMAIN}"
echo "  - Player: https://${PLAYER_DOMAIN}"
echo "  - API:    https://${API_DOMAIN}"

# Update system
print_step "2" "System Update"
apt update && apt upgrade -y
print_success "System updated"

# Install Node.js 18
print_step "3" "Installing Node.js ${NODE_VERSION}"
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
    apt install -y nodejs
    print_success "Node.js installed: $(node -v)"
else
    print_success "Node.js already installed: $(node -v)"
fi

# Install MySQL 8.0
print_step "4" "Installing MySQL 8.0"
if ! command -v mysql &> /dev/null; then
    apt install -y mysql-server
    systemctl start mysql
    systemctl enable mysql
    print_success "MySQL installed"
    
    # Secure MySQL installation
    mysql -e "ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY '${MYSQL_ROOT_PASS}';"
    mysql -e "DELETE FROM mysql.user WHERE User='';"
    mysql -e "DELETE FROM mysql.user WHERE User='root' AND Host NOT IN ('localhost', '127.0.0.1', '::1');"
    mysql -e "DROP DATABASE IF EXISTS test;"
    mysql -e "DELETE FROM mysql.db WHERE Db='test' OR Db='test\\_%';"
    mysql -e "FLUSH PRIVILEGES;"
    print_success "MySQL secured"
else
    print_success "MySQL already installed"
fi

# Create database and user
print_step "5" "Setting up Database"
mysql -uroot -p${MYSQL_ROOT_PASS} <<EOF
CREATE DATABASE IF NOT EXISTS ${DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '${DB_USER}'@'localhost' IDENTIFIED BY '${MYSQL_USER_PASS}';
GRANT ALL PRIVILEGES ON ${DB_NAME}.* TO '${DB_USER}'@'localhost';
FLUSH PRIVILEGES;
EOF
print_success "Database created: ${DB_NAME}"

# Install Nginx
print_step "6" "Installing Nginx"
if ! command -v nginx &> /dev/null; then
    apt install -y nginx
    systemctl start nginx
    systemctl enable nginx
    print_success "Nginx installed"
else
    print_success "Nginx already installed"
fi

# Install PM2
print_step "7" "Installing PM2"
if ! command -v pm2 &> /dev/null; then
    npm install -g pm2
    pm2 startup systemd -u root --hp /root
    print_success "PM2 installed"
else
    print_success "PM2 already installed"
fi

# Install Certbot
print_step "8" "Installing Certbot"
if ! command -v certbot &> /dev/null; then
    apt install -y certbot python3-certbot-nginx
    print_success "Certbot installed"
else
    print_success "Certbot already installed"
fi

# Create project directory
print_step "9" "Creating Project Directory"
mkdir -p ${PROJECT_DIR}
print_success "Directory created: ${PROJECT_DIR}"

# Generate JWT secrets
print_step "10" "Generating JWT Secrets"
JWT_SECRET=$(openssl rand -hex 32)
JWT_REFRESH_SECRET=$(openssl rand -hex 32)
print_success "JWT secrets generated"

# Create backend .env
print_step "11" "Creating Backend Configuration"
cat > ${PROJECT_DIR}/backend/.env <<EOF
# Database
DATABASE_URL="mysql://${DB_USER}:${MYSQL_USER_PASS}@localhost:3306/${DB_NAME}?schema=public"

# Server
PORT=3001
NODE_ENV=production

# JWT
JWT_SECRET="${JWT_SECRET}"
JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET}"

# CORS
CORS_ORIGINS="https://${ADMIN_DOMAIN},https://${PLAYER_DOMAIN}"

# File Upload
MAX_FILE_SIZE=100000000
UPLOAD_DIR=./uploads
EOF
print_success "Backend .env created"

# Create frontend-admin .env.local
print_step "12" "Creating Frontend Admin Configuration"
cat > ${PROJECT_DIR}/frontend-admin/.env.local <<EOF
NEXT_PUBLIC_API_URL=https://${API_DOMAIN}
NEXT_PUBLIC_WS_URL=wss://${API_DOMAIN}
NEXT_PUBLIC_APP_NAME=S7S Digital Signage
NODE_ENV=production
EOF
print_success "Frontend Admin .env.local created"

# Create web-player .env.local
print_step "13" "Creating Web Player Configuration"
cat > ${PROJECT_DIR}/web-player/.env.local <<EOF
VITE_API_URL=https://${API_DOMAIN}
VITE_WS_URL=wss://${API_DOMAIN}
NODE_ENV=production
EOF
print_success "Web Player .env.local created"

# Create PM2 ecosystem config
print_step "14" "Creating PM2 Configuration"
cat > ${PROJECT_DIR}/ecosystem.config.js <<EOF
module.exports = {
  apps: [
    {
      name: 's7s-backend',
      cwd: '${PROJECT_DIR}/backend',
      script: 'dist/main.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3001
      },
      error_file: '${PROJECT_DIR}/logs/backend-error.log',
      out_file: '${PROJECT_DIR}/logs/backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      max_memory_restart: '500M',
      autorestart: true,
      watch: false
    },
    {
      name: 's7s-frontend',
      cwd: '${PROJECT_DIR}/frontend-admin',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: '${PROJECT_DIR}/logs/frontend-error.log',
      out_file: '${PROJECT_DIR}/logs/frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      max_memory_restart: '400M',
      autorestart: true,
      watch: false
    },
    {
      name: 's7s-player',
      cwd: '${PROJECT_DIR}/web-player',
      script: 'node_modules/vite/bin/vite.js',
      args: 'preview --port 5173 --host',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 5173
      },
      error_file: '${PROJECT_DIR}/logs/player-error.log',
      out_file: '${PROJECT_DIR}/logs/player-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      max_memory_restart: '300M',
      autorestart: true,
      watch: false
    }
  ]
};
EOF
print_success "PM2 ecosystem.config.js created"

# Create Nginx configuration
print_step "15" "Creating Nginx Configuration"

# API backend
cat > /etc/nginx/sites-available/${API_DOMAIN} <<EOF
server {
    listen 80;
    server_name ${API_DOMAIN};

    client_max_body_size 100M;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # WebSocket support
        proxy_read_timeout 86400;
    }
}
EOF

# Admin frontend
cat > /etc/nginx/sites-available/${ADMIN_DOMAIN} <<EOF
server {
    listen 80;
    server_name ${ADMIN_DOMAIN};

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

# Player frontend
cat > /etc/nginx/sites-available/${PLAYER_DOMAIN} <<EOF
server {
    listen 80;
    server_name ${PLAYER_DOMAIN};

    location / {
        proxy_pass http://localhost:5173;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

# Enable sites
ln -sf /etc/nginx/sites-available/${API_DOMAIN} /etc/nginx/sites-enabled/
ln -sf /etc/nginx/sites-available/${ADMIN_DOMAIN} /etc/nginx/sites-enabled/
ln -sf /etc/nginx/sites-available/${PLAYER_DOMAIN} /etc/nginx/sites-enabled/

# Test and reload nginx
nginx -t && systemctl reload nginx
print_success "Nginx configured for 3 domains"

# Setup firewall
print_step "16" "Configuring Firewall"
ufw --force enable
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw reload
print_success "Firewall configured"

# Create logs directory
mkdir -p ${PROJECT_DIR}/logs
print_success "Logs directory created"

# Print completion message
echo ""
echo -e "${GREEN}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║          Server Setup Completed Successfully!         ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}Next Steps:${NC}"
echo ""
echo "1. Upload your project files to: ${PROJECT_DIR}"
echo "   Example: scp -r s7s-signage-system/* root@server:${PROJECT_DIR}/"
echo ""
echo "2. Install dependencies and build:"
echo "   cd ${PROJECT_DIR}/backend && npm install && npm run build"
echo "   cd ${PROJECT_DIR}/frontend-admin && npm install && npm run build"
echo "   cd ${PROJECT_DIR}/web-player && npm install && npm run build"
echo ""
echo "3. Run database migrations:"
echo "   cd ${PROJECT_DIR}/backend"
echo "   npx prisma generate"
echo "   npx prisma db push"
echo "   npx prisma db seed"
echo ""
echo "4. Start services with PM2:"
echo "   cd ${PROJECT_DIR}"
echo "   pm2 start ecosystem.config.js"
echo "   pm2 save"
echo ""
echo "5. Setup SSL certificates:"
echo "   certbot --nginx -d ${ADMIN_DOMAIN} -d ${PLAYER_DOMAIN} -d ${API_DOMAIN} --email ${SSL_EMAIL} --agree-tos --non-interactive"
echo ""
echo -e "${YELLOW}Important Information:${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "MySQL Root Password: ${MYSQL_ROOT_PASS}"
echo "MySQL User Password: ${MYSQL_USER_PASS}"
echo "JWT Secret: ${JWT_SECRET}"
echo "JWT Refresh Secret: ${JWT_REFRESH_SECRET}"
echo ""
echo "Save these credentials securely!"
echo ""
