# Image aplikasi untuk server sendiri (compose.prod.yml).
FROM node:22-alpine AS rakit
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=rakit /app .
USER node
EXPOSE 3000
CMD ["node", "server/index.js"]
