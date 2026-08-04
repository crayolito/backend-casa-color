# syntax=docker/dockerfile:1.7

# =============================================================================
# Stage 1 — deps: instala dependencias completas para build
# =============================================================================
FROM node:20-alpine AS deps
WORKDIR /app

# Copia primero los manifiestos para aprovechar la caché de Docker.
COPY package.json package-lock.json* ./

# Instala todas las dependencias (incluidas devDependencies) para el build.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --include=dev

# =============================================================================
# Stage 2 — builder: compila TypeScript a JavaScript
# =============================================================================
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Compila el proyecto. Genera dist/ (nest-cli.json: deleteOutDir: true)
RUN npm run build

# =============================================================================
# Stage 3 — prod-deps: dependencias de producción limpias y livianas
# =============================================================================
FROM node:20-alpine AS prod-deps
WORKDIR /app

COPY package.json package-lock.json* ./

# No correr `npm cache clean`: el mount BuildKit es compartido con el stage
# `deps` (paralelo) y clean --force falla con ENOTEMPTY. El cache no entra
# en la imagen final de todos modos.
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev

# =============================================================================
# Stage 4 — runtime: imagen final, mínima
# =============================================================================
FROM node:20-alpine AS runtime

# dumb-init como PID 1 (manejo correcto de señales, evita procesos zombie).
# curl para healthcheck.
RUN apk add --no-cache dumb-init curl

WORKDIR /app

# Usuario no-root por seguridad.
USER node

# Copia dependencias de producción, el código compilado y el package.json
# (necesario para que typeorm CLI encuentre su binario).
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/package.json ./package.json

ENV NODE_ENV=production

EXPOSE 3000

# Healthcheck. Ajustá el path si tu endpoint de health cambia.
# NestJS expone /docs (Swagger) por defecto — válido para verificar arranque.
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:3000/docs || exit 1

ENTRYPOINT ["dumb-init", "--"]

# Corre migraciones (con typeorm CLI apuntando al DataSource compilado en dist/)
# y luego levanta el server. Si preferís correr migraciones a mano la primera
# vez, reemplazá el CMD por: CMD ["node", "dist/main"]
CMD ["sh", "-c", "npx typeorm migration:run -d dist/database/data-source.js && node dist/main"]
