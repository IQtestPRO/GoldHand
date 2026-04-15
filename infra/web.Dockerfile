FROM node:20-alpine

WORKDIR /workspace

RUN corepack enable

COPY package.json pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN pnpm install --filter @gold-hand/web... --no-frozen-lockfile

COPY . .

EXPOSE 3000

CMD ["pnpm", "--filter", "@gold-hand/web", "dev", "--hostname", "0.0.0.0", "--port", "3000"]
