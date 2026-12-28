# ==============================================================================
# magic-scope 生产多阶段 Dockerfile（Node 22 Slim · 非 root 运行 · 零第三方运行时依赖）
# 构建命令（在仓库根目录执行）：
#   docker build -f deploy/Dockerfile -t magic-scope:prod .
# ==============================================================================

FROM node:22-slim AS builder
WORKDIR /workspace

RUN corepack enable && corepack prepare pnpm@11.5.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
COPY playground ./playground
COPY scripts ./scripts
COPY registry ./registry
COPY tsconfig.json ./

RUN pnpm install --frozen-lockfile && pnpm build:prod

FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    MS_STATIC_DIR=/app/static \
    MS_DATA_DIR=/app/data

# 仅拷贝纯自研零依赖运行时产物（server + mcp + tokens）及静态站点构建产物
COPY --from=builder /workspace/packages/tokens/package.json /app/node_modules/@magic-scope/tokens/package.json
COPY --from=builder /workspace/packages/tokens/dist /app/node_modules/@magic-scope/tokens/dist
COPY --from=builder /workspace/packages/mcp/package.json /app/node_modules/@magic-scope/mcp/package.json
COPY --from=builder /workspace/packages/mcp/dist /app/node_modules/@magic-scope/mcp/dist
COPY --from=builder /workspace/packages/server/package.json /app/server/package.json
COPY --from=builder /workspace/packages/server/dist /app/server/dist
COPY --from=builder /workspace/playground/showcase/dist /app/static

RUN mkdir -p /app/data && chown -R node:node /app

USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/api/ms/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "/app/server/dist/cli.js"]
