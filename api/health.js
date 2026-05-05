/**
 * GET /api/health
 *
 * 健康检查 & 诊断
 */

const { setCORS, handlePreflight } = require('./_lib/middleware');
const { listProviders } = require('./_lib/key-store');

module.exports = async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  setCORS(res);

  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    providers: listProviders(),
  });
};
