// Returns a 1 h signed play URL. The lock is enforced HERE: the database function fady_play_key only returns
// the object key when the student's code+password are valid, the student has an active package and the video is
// published for his group. The teacher (valid admin session) can preview any video.
const { ip, sameOrigin, over, SB_URL, SB_ANON, adminOk, body } = require('./_guard');
const store = require('./_store');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!sameOrigin(req)) return res.status(403).json({ error: 'forbidden' });
  if (over('vid:' + ip(req), 200, 3600 * 1000)) return res.status(429).json({ error: 'slow_down' });
  if (!store.configured()) return res.status(503).json({ error: 'not_configured' });
  const b = body(req);
  const id = String(b.id || '');
  if (!/^[\w-]{1,64}$/.test(id)) return res.status(400).json({ error: 'bad_input' });
  let key = null;
  try {
    if ((req.headers.authorization || '') && await adminOk(req)) {
      const tok = req.headers.authorization.replace(/^Bearer\s+/i, '');
      const r = await fetch(`${SB_URL()}/rest/v1/fady_videos?select=data&id=eq.${encodeURIComponent(id)}&limit=1`, { headers: { apikey: SB_ANON(), Authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(6000) });
      const rows = r.ok ? await r.json() : [];
      key = rows[0] && rows[0].data && rows[0].data.key || null;
    } else {
      const code = String(b.code || ''), pass = String(b.pass || '');
      if (!code || code.length > 40 || pass.length > 80) return res.status(400).json({ error: 'bad_input' });
      if (over('vc:' + code, 60, 3600 * 1000)) return res.status(429).json({ error: 'slow_down' });
      const r = await fetch(`${SB_URL()}/rest/v1/rpc/fady_play_key`, { method: 'POST', headers: { apikey: SB_ANON(), Authorization: 'Bearer ' + SB_ANON(), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code, p_pass: pass, p_id: id }), signal: AbortSignal.timeout(6000) });
      key = r.ok ? await r.json() : null;
    }
  } catch (e) { return res.status(503).json({ error: 'unavailable' }) }
  if (!key || typeof key !== 'string' || !/^v\/[0-9a-f]{32}\.(mp4|webm|mov)$/.test(key)) return res.status(403).json({ error: 'locked' });
  const url = await store.playUrl(key, 3600);
  return url ? res.status(200).json({ url }) : res.status(503).json({ error: 'unavailable' });
};
