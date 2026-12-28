# `@magic-scope/server`

零第三方依赖的 Node.js 配套全栈后端引擎（可直接挂载到 Vite `configureServer`、Node `http.createServer` 或任意标准 `(req, res, next)` 中间件管线）。

## 提供端点（默认前缀 `/api/ms`）

- `GET /health`：服务健康探针与后端能力清单
- `POST /uploads/init`、`PUT /uploads/:id/chunk/:index`、`POST /uploads/:id/complete`、`GET /uploads`：大文件分片上传、断点续传、SHA-256 完整性校验与重复文件秒传
- `GET /events`：Server-Sent Events (SSE) 实时遥测与跨标签页协同推流
- `GET /collab/:room`、`POST /collab/:room`：带递增版本号的多端实时协同状态同步
- `GET /grid/query`：十万级服务端真检索、排序与分页切片引擎
- `GET /forms`、`POST /forms`、`POST /forms/:id/submit`：表单设计器 Schema 与提交数据持久化
- `GET/POST /mcp`：嵌入 `@magic-scope/mcp` 的 Streamable HTTP JSON-RPC 2.0 端点
- `POST /ai/compose`：页面意图编排接口；默认本地零 Key 走确定性 MCP 蓝图引擎，配置环境变量 `MS_AI_API_KEY`（可选 `MS_AI_BASE_URL` / `MS_AI_MODEL`）后自动升级外部大模型推理
