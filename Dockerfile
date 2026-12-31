# Stage 1: Build backend (TypeScript) and frontend (Vite)
FROM node:20-alpine AS builder
WORKDIR /app

COPY server/package*.json ./server/
COPY web/package*.json ./web/
RUN npm ci --prefix server && npm ci --prefix web

COPY server ./server
COPY web ./web

RUN npm run build --prefix server && npm run build --prefix web

# Stage 2: Production runtime
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY server/package*.json ./server/
RUN npm ci --omit=dev --prefix server

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/web/dist ./web/dist

WORKDIR /app/server
EXPOSE 4000

CMD ["node", "dist/index.js"]
