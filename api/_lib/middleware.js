/**
 * CORS 中间件 & 通用工具
 */

function setCORS(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function handlePreflight(req, res) {
  if (req.method === 'OPTIONS') {
    setCORS(res);
    res.status(204).end();
    return true;
  }
  return false;
}

function sendError(res, status, message, details) {
  setCORS(res);
  res.status(status).json({
    error: { message, ...(details ? { details } : {}) }
  });
}

/**
 * 读取请求体（兼容 Vercel 的自动解析）
 */
function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body) {
      resolve(typeof req.body === 'string' ? JSON.parse(req.body) : req.body);
      return;
    }
    let data = '';
    req.on('data', chunk => data += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(data)); }
      catch (e) { reject(new Error('请求体 JSON 解析失败')); }
    });
    req.on('error', reject);
  });
}

module.exports = { setCORS, handlePreflight, sendError, readBody };
