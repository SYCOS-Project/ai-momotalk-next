/**
 * GET /api/models?provider=ModelScope
 *
 * 代理模型列表请求。根据 provider 查找 key 并转发。
 */

const { setCORS, handlePreflight, sendError } = require('./_lib/middleware');
const { findKey } = require('./_lib/key-store');

const DEFAULT_MODELS_URL = {
  'ModelScope': 'https://api-inference.modelscope.cn/v1/models',
  'Gemai': 'https://api.gemai.cc/v1/models',
};

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  setCORS(res);

  if (req.method !== 'GET') {
    return sendError(res, 405, '只支持 GET 请求');
  }

  const { provider, endpoint } = req.query;

  // 确定模型列表端点
  let modelsUrl = endpoint || DEFAULT_MODELS_URL[provider];
  if (!modelsUrl) {
    return sendError(res, 400, '缺少 endpoint 或 provider');
  }

  // 查找 API Key
  const apiKey = findKey(provider);
  if (!apiKey) {
    return sendError(res, 403, `未找到 provider "${provider}" 的 API Key`);
  }

  try {
    const upstreamRes = await fetch(modelsUrl, {
      headers: { 'Authorization': `Bearer ${apiKey}` },
    });

    const data = await upstreamRes.text();
    res.status(upstreamRes.status);
    res.setHeader('Content-Type', 'application/json');
    res.end(data);

  } catch (e) {
    sendError(res, 502, '获取模型列表失败: ' + e.message);
  }
};
