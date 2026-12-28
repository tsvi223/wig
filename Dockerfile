# syntax=docker/dockerfile:1

# ---------- build: bundle the API (imports shared code from /src) ----------
FROM node:22-alpine AS build
WORKDIR /app

COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci

COPY src ./src
COPY server/tsconfig.json ./server/
COPY server/src ./server/src
RUN cd server && npm run build

# ---------- runtime: production dependencies + bundled API only ----------
FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/server/dist ./dist

ENV PORT=4000
EXPOSE 4000
USER node
CMD ["node", "dist/index.js"]
