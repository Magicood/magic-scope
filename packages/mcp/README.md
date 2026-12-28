# `@magic-scope/mcp`

零第三方依赖、纯自研的 **Model Context Protocol (MCP)** 服务端，将 `magic-scope` 多框架设计系统（React / Vue 3 / Web Components）、OKLCH 主题派生引擎、28 项现代浏览器 Web API 与配套后端端点直接暴露给外部 AI 编程工具或智能体。

## 为什么无需 API Key？

作为标准 MCP 工具与知识服务端，`@magic-scope/mcp` 本地运行并由接入它的 AI 客户端发起调用，**核心能力完全不需要外部 API Key**。

## 接入方式

### 1. 本地 stdio 模式（推荐）

在任意支持 MCP 的客户端配置中加入：

```json
{
  "mcpServers": {
    "magic-scope": {
      "command": "npx",
      "args": ["-y", "@magic-scope/mcp"]
    }
  }
}
```

### 2. Streamable HTTP 模式

与 `@magic-scope/server` 联合挂载时，自动暴露 `POST /api/ms/mcp`（JSON-RPC 2.0）：

```json
{
  "mcpServers": {
    "magic-scope-http": {
      "url": "http://localhost:5179/api/ms/mcp"
    }
  }
}
```

## 内置能力清单

- **7 个工具（Tools）**：`list_components`、`get_component_spec`、`compose_page_blueprint`、`derive_aurora_theme`、`audit_ui_code`、`list_browser_capabilities`、`list_backend_endpoints`
- **3 个知识资源（Resources）**：`magic-scope://catalog/overview`、`magic-scope://tokens/themes`、`magic-scope://architecture/rules`
- **2 个提示模板（Prompts）**：`build-page-with-magic-scope`、`migrate-component-multi-framework`
