# ─── Stage 1: install dependencies ───────────────────────────────────────────
FROM node:22-alpine AS deps

WORKDIR /app

# Copy only manifests first to leverage layer cache
COPY package.json package-lock.json ./

# ci garante install reproduzível; --ignore-scripts previne scripts maliciosos de deps
RUN npm ci --ignore-scripts


# ─── Stage 2: runner ──────────────────────────────────────────────────────────
FROM node:22-alpine AS runner

# Usuário sem privilégio para rodar a aplicação
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copia deps instaladas no stage anterior
COPY --from=deps --chown=appuser:appgroup /app/node_modules ./node_modules

# Copia código-fonte (respeitando .dockerignore)
COPY --chown=appuser:appgroup . .

USER appuser

ENV NODE_ENV=development \
    # Expo precisa escutar em 0.0.0.0 para ser acessível fora do container
    EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0

# Metro bundler | Expo Go | Expo DevTools | Expo Web
EXPOSE 8081 19000 19001 19002

CMD ["npm", "start", "--", "--host", "lan"]
