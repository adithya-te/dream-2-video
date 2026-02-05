# Dream2Video Dockerfile
# Multi-stage build for production deployment

# ===== Stage 1: Build Frontend =====
FROM node:18-alpine AS frontend-build

WORKDIR /app/frontend

# Copy frontend package files
COPY frontend/package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy frontend source
COPY frontend/ ./

# Build frontend
RUN npm run build

# ===== Stage 2: Setup Backend =====
FROM node:18-alpine AS backend-setup

WORKDIR /app/backend

# Install FFmpeg for media processing
RUN apk add --no-cache ffmpeg

# Copy backend package files
COPY backend/package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy backend source
COPY backend/ ./

# ===== Stage 3: Production Image =====
FROM node:18-alpine

# Install FFmpeg
RUN apk add --no-cache ffmpeg

WORKDIR /app

# Copy backend from build stage
COPY --from=backend-setup /app/backend ./backend

# Copy frontend build from build stage
COPY --from=frontend-build /app/frontend/build ./frontend/build

# Create necessary directories
RUN mkdir -p /app/backend/uploads /app/backend/outputs /app/backend/outputs/temp

# Set permissions
RUN chmod -R 755 /app/backend

# Expose port
EXPOSE 5000

# Set environment
ENV NODE_ENV=production
ENV PORT=5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start application
WORKDIR /app/backend
CMD ["node", "server.js"]