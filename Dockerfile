# syntax=docker/dockerfile:1
# Продакшен-образ «Скоро встреча»: Next.js (output: 'standalone') + Payload.
# Сборка:   docker build -t wmn:local .
# Миграции: docker build --target migrator -t wmn-migrate:local .   (подробно — docs/deploy.md)

ARG NODE_IMAGE=node:24-alpine

# ---------- базовый слой ----------
FROM ${NODE_IMAGE} AS base
# libc6-compat — для нативных модулей, собранных под glibc; sharp ставит свою musl-сборку libvips.
RUN apk add --no-cache libc6-compat
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    NEXT_TELEMETRY_DISABLED=1
# Версия pnpm берётся из packageManager в package.json.
RUN corepack enable
WORKDIR /app

# ---------- зависимости ----------
FROM base AS deps
COPY package.json pnpm-lock.yaml .npmrc ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    pnpm install --frozen-lockfile --config.engine-strict=false

# ---------- сборка ----------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# `next build` не ходит в БД: страницы фронтенда статические, админка и API — динамические.
# Но payload.config читается при сборке, поэтому нужны непустые значения. Это заглушки только
# для сборки: настоящие секреты передаются при запуске контейнера и в образ не попадают.
ARG DATABASE_URL=postgres://build:build@127.0.0.1:5432/build
ARG PAYLOAD_SECRET=build-only-not-a-secret
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV DATABASE_URL=${DATABASE_URL} \
    PAYLOAD_SECRET=${PAYLOAD_SECRET} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
RUN pnpm run build

# ---------- миграции (отдельный образ с исходниками и Payload CLI) ----------
FROM builder AS migrator
ENV NODE_ENV=production
# Сбрасываем заглушки сборки: переменные обязаны прийти из окружения запуска.
ENV DATABASE_URL= PAYLOAD_SECRET=
USER node
CMD ["pnpm", "payload", "migrate"]

# ---------- рантайм ----------
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs

# standalone не копирует public и .next/static — кладём их рядом с server.js.
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# /srochno — статическая страница без запросов к БД: отвечает, пока жив сам сервер.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/srochno" || exit 1

CMD ["node", "server.js"]
