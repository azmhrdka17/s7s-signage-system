# Single stage build (simpler for debugging)
FROM node:20-alpine

WORKDIR /app

# Install OpenSSL (required by Prisma)
RUN apk add --no-cache openssl libc6-compat

# Copy backend files only
COPY backend/package*.json ./
COPY backend/prisma ./prisma/
COPY backend/nest-cli.json ./
COPY backend/tsconfig*.json ./
COPY backend/src ./src/

# Install ALL dependencies (dev + prod)
RUN npm ci

# Generate Prisma Client
RUN npx prisma generate

# Build application
RUN npm run build || (echo "Build failed!" && exit 1)

# Debug: Check what's in dist/
RUN echo "Contents of dist folder:" && ls -la dist/ && echo "Contents of src folder:" && ls -la src/

# Expose port
EXPOSE 3000

# Start command
CMD ["npm", "run", "start:prod"]
