// Video storage on Backblaze B2 (S3-compatible API). Private bucket: every URL is a short-lived SigV4 presigned URL.
// Env: S3_ENDPOINT (host only, e.g. s3.us-west-004.backblazeb2.com), S3_REGION (us-west-004), S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY
const crypto = require('crypto');
const S3 = () => ({
  endpoint: (process.env.S3_ENDPOINT || '').replace(/^https?:\/\//, '').replace(/\/$/, ''),
  region: process.env.S3_REGION || '',
  bucket: process.env.S3_BUCKET || '',
  key: process.env.S3_ACCESS_KEY_ID || '',
  secret: process.env.S3_SECRET_ACCESS_KEY || ''
});
const configured = () => { const s = S3(); return !!(s.endpoint && s.region && s.bucket && s.key && s.secret) };
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const hmac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
function sign(method, key, expires) {
  const s = S3();
  const amz = new Date().toISOString().replace(/[:-]|\.\d{3}/g, '');
  const day = amz.slice(0, 8);
  const scope = `${day}/${s.region}/s3/aws4_request`;
  const path = '/' + s.bucket + '/' + key.split('/').map(enc).join('/');
  const q = { 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${s.key}/${scope}`, 'X-Amz-Date': amz, 'X-Amz-Expires': String(expires), 'X-Amz-SignedHeaders': 'host' };
  const canonQ = Object.keys(q).sort().map(k => enc(k) + '=' + enc(q[k])).join('&');
  const canon = [method, path, canonQ, 'host:' + s.endpoint + '\n', 'host', 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', amz, scope, sha256(canon)].join('\n');
  const k = hmac(hmac(hmac(hmac('AWS4' + s.secret, day), s.region), 's3'), 'aws4_request');
  const sig = crypto.createHmac('sha256', k).update(toSign).digest('hex');
  return `https://${s.endpoint}${path}?${canonQ}&X-Amz-Signature=${sig}`;
}
const playUrl = async (key, seconds = 3600) => configured() ? sign('GET', key, seconds) : null;
const uploadUrl = async (key, seconds = 3600) => configured() ? sign('PUT', key, seconds) : null;
async function remove(key) { if (!configured()) return false; const r = await fetch(sign('DELETE', key, 300), { method: 'DELETE' }).catch(() => null); return !!(r && (r.ok || r.status === 404)); }
module.exports = { configured, playUrl, uploadUrl, remove };
