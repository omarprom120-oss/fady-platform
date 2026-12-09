// Shared helpers: origin check, client IP, best-effort in-memory rate limit.
const buckets = new Map();
function ip(req) {
  const h = req.headers;
  return String(h['x-vercel-forwarded-for'] || h['x-real-ip'] || (h['x-forwarded-for'] || '').split(',')[0] || 'unknown').trim().slice(0, 64);
}
function sameOrigin(req) {
  const o = req.headers.origin;
  if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch (e) { return false; }
}
function over(key, max, windowMs) {
  const now = Date.now();
  const w = (buckets.get(key) || []).filter(t => now - t < windowMs);
  w.push(now); buckets.set(key, w);
  if (buckets.size > 20000) { for (const k of buckets.keys()) { buckets.delete(k); if (buckets.size < 10000) break; } }
  return w.length > max;
}
const SB_URL = () => (process.env.SUPABASE_URL || 'https://gauuqhyqkljdcmfuavkg.supabase.co').replace(/\/$/, '');
const SB_ANON = () => process.env.SUPABASE_ANON_KEY || 'sb_publishable_uBd3mDxcfYp525ZMRfaWcA__uwfFIbP';
const ADMIN_EMAIL = () => (process.env.ADMIN_EMAIL || 'teacher@fady.demo').toLowerCase();
// true when the Bearer token is a valid Supabase session of the teacher account
async function adminOk(req) {
  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!tok) return false;
  try {
    const r = await fetch(SB_URL() + '/auth/v1/user', { headers: { apikey: SB_ANON(), Authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return false;
    const u = await r.json();
    return String(u.email || '').toLowerCase() === ADMIN_EMAIL();
  } catch (e) { return false; }
}
function body(req) { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b) } catch (e) { b = {} } } return b || {}; }
module.exports = { ip, sameOrigin, over, SB_URL, SB_ANON, adminOk, body };
