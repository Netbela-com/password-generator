# Stage 1: lint and build the static site
FROM node:24-alpine AS builder

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

COPY package*.json ./
RUN npm ci

COPY . .

# Lint first: a failure here fails the build, so a broken commit never
# replaces the running version. The build itself type-checks.
RUN npm run lint

# Writes the static site to /app/out
RUN npm run build

# Stage 2: serve the static files. No Node.js and no application code runs in
# production, only a web server handing out files.
FROM caddy:2-alpine AS runner

RUN adduser -D -u 1001 app \
    && chown -R app:app /data /config

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=builder /app/out /srv

USER app

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
    CMD wget -qO /dev/null http://127.0.0.1:3000/ || exit 1
