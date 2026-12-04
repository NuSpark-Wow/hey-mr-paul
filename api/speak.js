// Speaks Mr. Paul's answer in Paul's cloned voice (ElevenLabs text-to-speech)
const { originAllowed, setCors } = require('./_shared');

const VOICE_ID = process.env.HMP_VOICE_ID || 'sumSx72mO93d2i8Wl5q0'; // Paul M - newscaster, passionate
const TTS_MODEL = process.env.HMP_TTS_MODEL || 'eleven_flash_v2_5';

module.exports = async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'Not allowed' });

  try {
    const { text } = req.body || {};
    if (!text) return res.status(400).json({ error: 'No text' });

    const r = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg'
        },
        body: JSON.stringify({
          text: text.slice(0, 1200),
          model_id: TTS_MODEL,
          voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.35, use_speaker_boost: true }
        })
      }
    );
    if (!r.ok) {
      const t = await r.text();
      return res.status(502).json({ error: 'Voice failed', detail: t.slice(0, 300) });
    }
    const audio = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(audio);
  } catch (e) {
    return res.status(500).json({ error: 'Voice failed' });
  }
};
