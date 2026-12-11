# Imagen de producción: servidor + worker en un solo proceso (sección 6.7 de la spec).
# Las migraciones NO corren al arrancar: van como paso previo del deploy
# (`node dist/migrate.js`), así dos réplicas no migran a la vez.
#
# Probar local:
#   docker build -t bots-esteticas .
#   docker run --rm -p 3000:3000 --env-file .env bots-esteticas

# Imagen base fijada por digest, igual que las acciones de CI por SHA: un tag se puede mover.
# Para actualizarla: el digest nuevo de node:22-alpine en Docker Hub, en un PR propio.
ARG NODE_IMAGE=node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498

# --- Dependencias y compilación ---
FROM ${NODE_IMAGE} AS build
WORKDIR /app
# Corepack instala la versión exacta de pnpm de "packageManager" (con su hash), sin preguntar.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

# Primero solo los manifiestos: si no cambian, Docker reusa la capa de dependencias.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN pnpm build

# --- Solo dependencias de producción ---
FROM ${NODE_IMAGE} AS prod-deps
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod

# --- Imagen final ---
FROM ${NODE_IMAGE}
WORKDIR /app
ENV NODE_ENV=production

# Los archivos quedan de root y el proceso solo los lee: si alguien explota el servidor, no
# puede reescribir el código mientras el contenedor vive. La app no escribe en disco.
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# runMigrations las busca en ../../migrations desde dist/shared/.
COPY migrations ./migrations
COPY package.json ./

# Sin root: si alguien explota el proceso, no es dueño del contenedor.
USER node

EXPOSE 3000
# Sin `pnpm start`: node directo recibe SIGTERM y hace el apagado ordenado de main.ts.
CMD ["node", "dist/main.js"]
