/**
 * POST /api/chat/completions
 *
 * 请求体格式：
 * {
 *   "provider": "ModelScope",          // API 提供商名称（用于查找 key）
 *   "endpoint": "https://...",         // 目标 API 端点（可选，不传则用 provider 默认值）
 *   "model": "deepseek-v4-pro",
 *   "messages": [...],
 *   "stream": true,
 *   ...                                // 其他 OpenAI 兼容参数
 * }
 *
 * 环境变量：
 *   API_KEYS={"ModelScope":"ms-xxx","Gemai":"sk-xxx"}
 *   或 API_KEY_ModelScope=ms-xxx
 */

const { setCORS, handlePreflight, sendError, readBody } = require('../_lib/middleware');
const { findKey } = require('../_lib/key-store');

// provider 默认端点（可选，方便用户省略 endpoint）
const DEFAULT_ENDPOINTS = {
  'ModelScope': 'https://api-inference.modelscope.cn/v1/chat/completions',
  'Gemai': 'https://api.gemai.cc/v1/chat/completions',
};

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  setCORS(res);

  if (req.method !== 'POST') {
    return sendError(res, 405, '只支持 POST 请求');
  }

  let body;
  try {
    body = await readBody(req);
  } catch (e) {
    return sendError(res, 400, e.message);
  }

  const { provider, endpoint, stream, ...rest } = body;

  // 确定目标端点
  const targetEndpoint = endpoint || DEFAULT_ENDPOINTS[provider];
  if (!targetEndpoint) {
    return sendError(res, 400, '缺少 endpoint 或 provider', {
      hint: '请在请求中指定 endpoint 或使用已注册的 provider 名称',
      registered: Object.keys(DEFAULT_ENDPOINTS)
    });
  }

  // 查找 API Key
  const apiKey = findKey(provider);
  if (!apiKey) {
    return sendError(res, 403, `未找到 provider "${provider}" 的 API Key`, {
      hint: '请在 Vercel 环境变量中配置 API_KEYS 或 API_KEY_' + provider
    });
  }

  // 构建上游请求
  const upstreamBody = {
    ...rest,
    stream: !!stream,
  };

  // 如果前端没传 model 但 body 里有，保留
  if (!upstreamBody.model && body.model) {
    upstreamBody.model = body.model;
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
  };

  try {
    const upstreamRes = await fetch(targetEndpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(upstreamBody),
    });

    // --- 流式响应 ---
    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');

      if (!upstreamRes.ok) {
        // 上游返回错误，读取并转发
        const errText = await upstreamRes.text();
        res.status(upstreamRes.status);
        res.end(JSON.stringify({ error: { message: `上游 API 错误 (${upstreamRes.status})`, details: errText } }));
        return;
      }

      // 直接管道转发 SSE 流
      const reader = upstreamRes.body.getReader();
      const decoder = new TextDecoder();

      res.status(200);

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = typeof value === 'string' ? value : decoder.decode(value, { stream: true });
          res.write(chunk);
        }
      } catch (e) {
        // 客户端断开连接等
        console.warn('[stream] 转发中断:', e.message);
      } finally {
        res.end();
      }
      return;
    }

    // --- 非流式响应 ---
    const data = await upstreamRes.text();

    if (!upstreamRes.ok) {
      res.status(upstreamRes.status);
      try {
        res.json(JSON.parse(data));
      } catch {
        res.end(data);
      }
      return;
    }

    res.status(200);
    res.setHeader('Content-Type', 'application/json');
    res.end(data);

  } catch (e) {
    console.error('[proxy] 请求失败:', e);
    sendError(res, 502, '代理请求失败: ' + e.message);
  }
};
