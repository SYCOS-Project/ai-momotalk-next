/**
 * API Key 配置
 *
 * 环境变量格式：API_KEYS={"ModelScope":"ms-xxx","Gemai":"sk-xxx","MyProvider":"sk-yyy"}
 *
 * 也可以用单独的环境变量：API_KEY_ModelScope=ms-xxx
 * 两者会合并，单独变量优先级更高。
 */

let _parsedKeys = null;

function parseKeyMap() {
  if (_parsedKeys) return _parsedKeys;
  const map = {};

  // 1. 从 API_KEYS JSON 解析
  try {
    const json = process.env.API_KEYS;
    if (json) Object.assign(map, JSON.parse(json));
  } catch (e) {
    console.warn('[key-store] API_KEYS JSON 解析失败:', e.message);
  }

  // 2. 从单独的 API_KEY_* 变量合并（优先级更高）
  for (const [k, v] of Object.entries(process.env)) {
    if (k.startsWith('API_KEY_') && k !== 'API_KEYS' && v) {
      const provider = k.slice(8); // 去掉 "API_KEY_" 前缀
      map[provider] = v;
    }
  }

  _parsedKeys = map;
  return map;
}

/**
 * 根据 provider 名称查找 API Key
 * 支持模糊匹配（忽略大小写、空格）
 */
function findKey(provider) {
  if (!provider) return null;
  const map = parseKeyMap();

  // 精确匹配
  if (map[provider]) return map[provider];

  // 忽略大小写匹配
  const lower = provider.toLowerCase();
  for (const [k, v] of Object.entries(map)) {
    if (k.toLowerCase() === lower) return v;
  }

  return null;
}

/**
 * 获取所有已配置的 provider 列表
 */
function listProviders() {
  return Object.keys(parseKeyMap());
}

module.exports = { findKey, listProviders, parseKeyMap };
