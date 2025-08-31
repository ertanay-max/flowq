FROM node:18-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

FROM base AS deps
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force
RUN npm prune --production

FROM base AS runner
COPY package*.json ./
RUN npm ci
COPY . .
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
RUN apk add --no-cache dumb-init curl
RUN chown -R nextjs:nodejs .

USER nextjs
EXPOSE 3000
ENV PORT=3000 NODE_ENV=development NEXT_TELEMETRY_DISABLED=1

ENTRYPOINT ["dumb-init", "--"]
CMD ["npm", "run", "dev"]