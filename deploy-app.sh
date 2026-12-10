#!/bin/bash

################################################################################
# S7S Digital Signage - Application Deployment Script
# Run this AFTER deploy-setup.sh
################################################################################

set -e  # Exit on error

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PROJECT_DIR="/var/www/s7s-signage"

echo -e "${BLUE}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   S7S Digital Signage - Application Deployment        ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════╝${NC}"
echo ""

# Function to print step
print_step() {
    echo -e "\n${GREEN}[STEP $1]${NC} $2"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Check if project directory exists
if [ ! -d "${PROJECT_DIR}" ]; then
    print_error "Project directory not found: ${PROJECT_DIR}"
    print_warning "Please upload your project files first!"
    exit 1
fi

# Backend deployment
print_step "1" "Deploying Backend"
cd ${PROJECT_DIR}/backend

if [ ! -f "package.json" ]; then
    print_error "Backend package.json not found!"
    exit 1
fi

print_success "Installing backend dependencies..."
npm ci --omit=dev

print_success "Generating Prisma client..."
npx prisma generate

print_success "Building backend..."
npm run build

if [ ! -d "dist" ]; then
    print_error "Backend build failed - dist directory not created"
    exit 1
fi

print_success "Pushing database schema..."
npx prisma db push --accept-data-loss

print_success "Seeding database..."
npx prisma db seed || print_warning "Seed failed (might be already seeded)"

print_success "Backend deployed successfully"

# Frontend Admin deployment
print_step "2" "Deploying Frontend Admin"
cd ${PROJECT_DIR}/frontend-admin

if [ ! -f "package.json" ]; then
    print_error "Frontend Admin package.json not found!"
    exit 1
fi

print_success "Installing frontend admin dependencies..."
npm ci

print_success "Building frontend admin..."
npm run build

if [ ! -d ".next" ]; then
    print_error "Frontend admin build failed - .next directory not created"
    exit 1
fi

print_success "Frontend Admin deployed successfully"

# Web Player deployment
print_step "3" "Deploying Web Player"
cd ${PROJECT_DIR}/web-player

if [ ! -f "package.json" ]; then
    print_error "Web Player package.json not found!"
    exit 1
fi

print_success "Installing web player dependencies..."
npm ci

print_success "Building web player..."
npm run build

if [ ! -d "dist" ]; then
    print_error "Web player build failed - dist directory not created"
    exit 1
fi

print_success "Web Player deployed successfully"

# PM2 deployment
print_step "4" "Starting Services with PM2"
cd ${PROJECT_DIR}

# Stop existing processes
pm2 delete all || true

print_success "Starting PM2 services..."
pm2 start ecosystem.config.js

print_success "Saving PM2 configuration..."
pm2 save

print_success "Services started successfully"

# Health check
print_step "5" "Running Health Checks"
sleep 5

echo ""
echo "Backend status:"
pm2 show s7s-backend | grep -E "status|uptime|restarts|memory"

echo ""
echo "Frontend Admin status:"
pm2 show s7s-frontend | grep -E "status|uptime|restarts|memory"

echo ""
echo "Web Player status:"
pm2 show s7s-player | grep -E "status|uptime|restarts|memory"

# Check if all services are online
BACKEND_STATUS=$(pm2 jlist | jq -r '.[] | select(.name=="s7s-backend") | .pm2_env.status')
FRONTEND_STATUS=$(pm2 jlist | jq -r '.[] | select(.name=="s7s-frontend") | .pm2_env.status')
PLAYER_STATUS=$(pm2 jlist | jq -r '.[] | select(.name=="s7s-player") | .pm2_env.status')

if [ "$BACKEND_STATUS" != "online" ] || [ "$FRONTEND_STATUS" != "online" ] || [ "$PLAYER_STATUS" != "online" ]; then
    print_error "Some services failed to start!"
    echo ""
    echo "Check logs:"
    echo "  pm2 logs s7s-backend --lines 50"
    echo "  pm2 logs s7s-frontend --lines 50"
    echo "  pm2 logs s7s-player --lines 50"
    exit 1
fi

# SSL setup reminder
print_step "6" "SSL Certificate Setup"
read -p "Do you want to setup SSL certificates now? (y/n): " SETUP_SSL

if [ "$SETUP_SSL" = "y" ] || [ "$SETUP_SSL" = "Y" ]; then
    # Extract domains from nginx config
    DOMAINS=$(grep -h "server_name" /etc/nginx/sites-enabled/* | awk '{print $2}' | tr -d ';' | sort -u | tr '\n' ' ')
    
    read -p "Enter your email for SSL certificate: " SSL_EMAIL
    
    print_success "Setting up SSL certificates..."
    certbot --nginx -d $DOMAINS --email $SSL_EMAIL --agree-tos --non-interactive --redirect
    
    print_success "SSL certificates installed!"
    print_success "Auto-renewal is enabled"
else
    print_warning "Skipping SSL setup"
    echo "You can run SSL setup later with:"
    echo "  certbot --nginx -d admin.yourdomain.com -d player.yourdomain.com -d api.yourdomain.com"
fi

# Print final status
echo ""
echo -e "${GREEN}╔════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║         Deployment Completed Successfully! 🎉         ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${BLUE}Service URLs:${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Get domains from nginx
ADMIN_DOMAIN=$(grep "server_name" /etc/nginx/sites-enabled/* | grep "3000" | awk '{print $2}' | tr -d ';' | head -1)
PLAYER_DOMAIN=$(grep "server_name" /etc/nginx/sites-enabled/* | grep "5173" | awk '{print $2}' | tr -d ';' | head -1)
API_DOMAIN=$(grep "server_name" /etc/nginx/sites-enabled/* | grep "3001" | awk '{print $2}' | tr -d ';' | head -1)

PROTOCOL="http"
if [ "$SETUP_SSL" = "y" ] || [ "$SETUP_SSL" = "Y" ]; then
    PROTOCOL="https"
fi

echo "Admin Panel:  ${PROTOCOL}://${ADMIN_DOMAIN}"
echo "Web Player:   ${PROTOCOL}://${PLAYER_DOMAIN}"
echo "API Backend:  ${PROTOCOL}://${API_DOMAIN}"
echo ""
echo -e "${BLUE}Default Login Credentials:${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Admin:    admin@example.com / admin123"
echo "Operator: operator@example.com / operator123"
echo ""
echo -e "${YELLOW}⚠ IMPORTANT: Change default passwords immediately!${NC}"
echo ""
echo -e "${BLUE}Useful Commands:${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "View all services:    pm2 status"
echo "View logs:            pm2 logs"
echo "View backend logs:    pm2 logs s7s-backend"
echo "Restart backend:      pm2 restart s7s-backend"
echo "Restart all:          pm2 restart all"
echo "Stop all:             pm2 stop all"
echo "Monitor services:     pm2 monit"
echo ""
echo "Check database:       mysql -u s7s_user -p s7s_signage"
echo "Nginx status:         systemctl status nginx"
echo "Reload nginx:         nginx -t && systemctl reload nginx"
echo ""
echo "SSL renewal test:     certbot renew --dry-run"
echo "Check SSL expiry:     certbot certificates"
echo ""
echo -e "${GREEN}Deployment completed at: $(date)${NC}"
echo ""
