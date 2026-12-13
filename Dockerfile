# Stage 1: Building the code
FROM node:24-alpine AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

# Copy package.json and package-lock.json
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy the rest of the code
COPY . .

# Lint first: a failure here fails the build, so a broken commit never
# replaces the running version. The build itself type-checks.
RUN npm run lint

# Build the Next.js application
RUN npm run build

# Stage 2: Run the app with minimal image
FROM node:24-alpine AS runner

WORKDIR /app

# Set to production environment
ENV NODE_ENV=production
# Listen on every interface; the standalone server otherwise binds to the
# container hostname only, which the health check below cannot reach.
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1

# Create a non-root user to run the app
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy necessary files from builder stage
COPY --from=builder /app/next.config.ts ./
COPY --from=builder /app/package.json ./package.json

# Copy the standalone output directory
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Switch to non-root user
USER nextjs

# Expose the port the app will run on
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
    CMD wget -qO /dev/null http://127.0.0.1:3000/ || exit 1

# Set the command to run the app
CMD ["node", "server.js"]
