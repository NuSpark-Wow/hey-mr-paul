// Turns the visitor's spoken question into text (ElevenLabs speech-to-text)
const { originAllowed, setCors } = require('./_shared');

module.exports = async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'Not allowed' });

  try {
    const { audio, mime } = req.body || {};
    if (!audio) return res.status(400).json({ error: 'No audio' });

    const buf = Buffer.from(audio, 'base64');
    const type = mime || 'audio/webm';
    const ext = type.includes('mp4') ? 'mp4' : type.includes('ogg') ? 'ogg' : 'webm';

    const form = new FormData();
    form.append('model_id', process.env.HMP_STT_MODEL || 'scribe_v1');
    form.append('language_code', 'en');
    form.append('file', new Blob([buf], { type }), `question.${ext}`);

    if (!process.env.ELEVENLABS_API_KEY) {
      return res.status(500).json({ error: 'Missing ELEVENLABS_API_KEY in Vercel' });
    }
    const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY },
      body: form
    });
    if (!r.ok) {
      const t = await r.text();
      return res.status(502).json({ error: 'Listening failed', detail: t.slice(0, 300) });
    }
    const j = await r.json();
    return res.status(200).json({ text: (j.text || '').trim() });
  } catch (e) {
    return res.status(500).json({ error: 'Listening failed' });
  }
};
