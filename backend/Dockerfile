# ── Stage 1: Build/install dependencies ──
FROM node:18-alpine AS builder

WORKDIR /app

# Copy only manifest files first — Docker layer caching means this layer
# (and the npm install layer) only invalidates when dependencies actually
# change, not on every source code edit. This is the single biggest lever
# for fast rebuilds in CI.
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

# ── Stage 2: Runtime image ──
FROM node:18-alpine AS runtime

# Security: run as a non-root user, not the default root
RUN addgroup -g 1001 -S nodejs && adduser -S mediconnect -u 1001

WORKDIR /app

# Only copy what's actually needed to RUN the app — no devDependencies,
# no test files, no .git, no source maps from the builder stage's intermediate state.
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src
COPY package*.json ./

# Create the logs directory Winston (Part 3) writes to in production, owned
# by the non-root user (avoids a runtime permission error on first log write)
RUN mkdir -p logs && chown -R mediconnect:nodejs logs

USER mediconnect

EXPOSE 5000

# Health check the container orchestrator (Render/Docker Swarm/K8s) can use
# to know if this specific container instance is actually serving traffic
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:5000/api/v1/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "src/server.js"]