# Single stage build (simpler for debugging)
FROM node:20-alpine

WORKDIR /app

# Install OpenSSL (required by Prisma)
RUN apk add --no-cache openssl libc6-compat

# Copy everything
COPY . .

# Install ALL dependencies (dev + prod)
RUN npm ci

# Generate Prisma Client
RUN npx prisma generate

# Build application
RUN npm run build

# List dist folder to verify build worked
RUN ls -la dist/

# Expose port
EXPOSE 3000

# Start command
CMD ["npm", "run", "start:prod"]
