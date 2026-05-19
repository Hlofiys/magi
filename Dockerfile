# ============================================================
# Stage 1: deps — install all dependencies
# ============================================================
FROM oven/bun:1-slim AS deps

WORKDIR /app

# Copy package manifests
COPY package.json package-lock.json ./

# Install dependencies (including devDependencies needed for build)
RUN bun install

# ============================================================
# Stage 2: builder — build the Next.js standalone output
# ============================================================
FROM oven/bun:1-slim AS builder

WORKDIR /app

# Copy installed node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy project source files
COPY . .

# Build the application
RUN bun run build

# ============================================================
# Stage 3: runner — minimal production image
# ============================================================
FROM oven/bun:1-slim AS runner

WORKDIR /app

# Create a non-root user with UID 1001
RUN groupadd --system --gid 1001 nodejs && \
    useradd --system --uid 1001 -g nodejs nextjs

# Copy standalone server (Next.js output)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

# Copy static assets (served directly by the standalone server)
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy public assets
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Switch to non-root user
USER nextjs

# Expose the application port
EXPOSE 3000

# Set the runtime environment
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Start the Next.js standalone server directly
CMD ["bun", "server.js"]
