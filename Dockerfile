FROM node:22-bookworm-slim AS web
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci --legacy-peer-deps
COPY client/ ./
RUN npm run build

FROM node:22-bookworm-slim
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server/ ./
COPY --from=web /app/client/build /app/client/build
ENV NODE_ENV=production SERVE_CLIENT=true PORT=5000
EXPOSE 5000
USER node
CMD ["node","server.js"]
