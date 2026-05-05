# AI MomoTalk Next - API 代理后端

安全的 API 代理层，保护你的 API Key 不被前端暴露。

## 项目结构

```
ai-momotalk-next/
├── api/                        # Vercel Serverless Functions
│   ├── chat/
│   │   └── completions.js      # POST /api/chat/completions - 主代理端点
│   ├── models.js               # GET  /api/models - 模型列表代理
│   ├── health.js               # GET  /api/health - 健康检查
│   └── _lib/
│       ├── middleware.js        # CORS 等通用中间件
│       └── key-store.js        # API Key 管理
├── public/                     # 前端静态文件（你的 index.html 放这里）
├── vercel.json                 # Vercel 部署配置
├── package.json
├── .env.example                # 环境变量示例
└── README.md
```

## API 接口

### POST /api/chat/completions

请求体：
```json
{
  "provider": "ModelScope",
  "model": "deepseek-ai/DeepSeek-V4-Pro",
  "messages": [{"role": "user", "content": "你好"}],
  "stream": true
}
```

- `provider`：API 提供商名称，用于查找对应的 Key
- `endpoint`：可选，直接指定目标 API 端点（优先级高于 provider 默认值）
- 其他字段原样转发给上游 API

### GET /api/models?provider=ModelScope

代理模型列表查询。

### GET /api/health

返回服务状态和已配置的 provider 列表。

## 部署步骤

### 1. 安装 Vercel CLI
```bash
npm i -g vercel
```

### 2. 登录
```bash
vercel login
```

### 3. 配置环境变量

在 Vercel 项目设置中添加环境变量：

**方式一：JSON 格式（推荐）**
```
API_KEYS={"ModelScope":"ms-xxx","Gemai":"sk-xxx","MyProvider":"sk-yyy"}
```

**方式二：单独变量**
```
API_KEY_ModelScope=ms-xxx
API_KEY_Gemai=sk-xxx
```

### 4. 部署
```bash
vercel --prod
```

### 5. 修改前端

将前端的 API 请求地址改为你的 Vercel 域名：
```
原来：https://api.gemai.cc/v1/chat/completions
改为：https://your-project.vercel.app/api/chat/completions
```

## 添加新的 API 提供商

1. 在环境变量的 `API_KEYS` JSON 中添加新条目
2. 或创建新的 `API_KEY_ProviderName=sk-xxx` 环境变量
3. 在 `api/chat/completions.js` 的 `DEFAULT_ENDPOINTS` 中可添加默认端点（可选）
4. 重新部署

## 安全说明

- API Key 只存在于服务端环境变量中，前端完全不可见
- 支持 CORS，可从任何域名调用
- 如需限制访问域名，修改 `vercel.json` 中的 `Access-Control-Allow-Origin`
