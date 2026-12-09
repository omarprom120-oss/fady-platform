// Teacher only: deletes the stored file (the table row is removed by the admin page itself).
const { ip, sameOrigin, over, adminOk, body } = require('./_guard');
const store = require('./_store');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'forbidden' });
  if (over('del:' + ip(req), 60, 3600 * 1000)) return res.status(429).json({ error: 'slow_down' });
  if (!(await adminOk(req))) return res.status(403).json({ error: 'admin_only' });
  const key = String(body(req).key || '');
  if (!/^v\/[0-9a-f]{32}\.(mp4|webm|mov)$/.test(key)) return res.status(400).json({ error: 'bad_input' });
  return res.status(200).json({ ok: await store.remove(key) });
};
