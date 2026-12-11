# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Production stage
FROM node:22-alpine

WORKDIR /app

# Set NODE_ENV to production
ENV NODE_ENV=production

# mongodump for the scheduled R2 database backup (installed before copying src so Docker caches this layer)
RUN apk add --no-cache mongodb-tools && \
    addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    mkdir -p /app/public /app/uploads /app/src/uploads

# Copy only necessary files from builder
COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src

# Set ownership of writable app directories
RUN chown -R nodejs:nodejs /app/public /app/uploads /app/src/uploads

USER nodejs

EXPOSE 5092

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=5 \
    CMD node -e "require('http').get('http://localhost:' + (process.env.PORT || 5092), (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})" || exit 1

CMD ["npm", "run", "prod"]
