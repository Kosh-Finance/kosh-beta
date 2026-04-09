FROM node:20-alpine AS base
RUN npm install -g pnpm@9.15.0

WORKDIR /app

# Copy workspace files
COPY package.json pnpm-workspace.yaml .npmrc ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/backend/package.json ./packages/backend/

# Install dependencies
RUN pnpm install --frozen-lockfile --filter @kosh/backend...

# Copy source
COPY packages/shared/src ./packages/shared/src
COPY packages/shared/tsconfig.json ./packages/shared/
COPY packages/backend/src ./packages/backend/src
COPY packages/backend/tsconfig.json ./packages/backend/
COPY packages/backend/drizzle.config.ts ./packages/backend/

# Build shared first, then backend
RUN pnpm --filter @kosh/shared run build
RUN pnpm --filter @kosh/backend run build

WORKDIR /app/packages/backend

EXPOSE 3001

CMD ["node", "dist/server.js"]
