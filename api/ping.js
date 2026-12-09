// Daily keep-alive (Vercel cron) so the free Supabase project does not pause from inactivity.
const { SB_URL, SB_ANON } = require('./_guard');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const r = await fetch(`${SB_URL()}/rest/v1/rpc/fady_public_stats`, { method: 'POST', headers: { apikey: SB_ANON(), Authorization: 'Bearer ' + SB_ANON(), 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) });
    return res.status(200).json({ ok: r.ok });
  } catch (e) { return res.status(200).json({ ok: false }) }
};
