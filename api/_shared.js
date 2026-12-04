// Shared helpers for Hey, Mr. Paul

const ALLOWED = [
  'nusparklearnwow.com',
  'nusparkpublishing.com',
  'vercel.app',
  'localhost'
];

function originAllowed(req) {
  const src = req.headers.origin || req.headers.referer || '';
  if (!src) return false;
  try {
    const host = new URL(src).hostname;
    return ALLOWED.some(d => host === d || host.endsWith('.' + d));
  } catch (e) {
    return false;
  }
}

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

// Optional daily limit per visitor (uses Upstash if KV_REST_API_URL and KV_REST_API_TOKEN are set)
async function underLimit(req) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return true;
  const limit = parseInt(process.env.HMP_DAILY_LIMIT || '20', 10);
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const key = `hmp:${day}:${ip}`;
  try {
    const r = await fetch(`${url}/incr/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const j = await r.json();
    if (j.result === 1) {
      await fetch(`${url}/expire/${encodeURIComponent(key)}/90000`, {
        headers: { Authorization: `Bearer ${token}` }
      });
    }
    return j.result <= limit;
  } catch (e) {
    return true;
  }
}

module.exports = { originAllowed, setCors, underLimit };
