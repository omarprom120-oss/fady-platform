// Teacher only: returns a presigned PUT URL so the browser uploads a video straight to the bucket.
const crypto = require('crypto');
const { ip, sameOrigin, over, adminOk, body } = require('./_guard');
const store = require('./_store');
const MAX = 1.5 * 1024 * 1024 * 1024;
const EXT = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'forbidden' });
  if (over('up:' + ip(req), 30, 3600 * 1000)) return res.status(429).json({ error: 'slow_down' });
  if (!(await adminOk(req))) return res.status(403).json({ error: 'admin_only' });
  if (!store.configured()) return res.status(503).json({ error: 'not_configured' });
  const b = body(req);
  const ext = EXT[String(b.type || '')];
  const size = Number(b.size);
  if (!ext || !Number.isFinite(size) || size < 1) return res.status(400).json({ error: 'bad_input' });
  if (size > MAX) return res.status(413).json({ error: 'too_big' });
  const key = 'v/' + crypto.randomBytes(16).toString('hex') + '.' + ext;
  const url = await store.uploadUrl(key, 3 * 3600);
  return res.status(200).json({ url, key });
};
