// Mr. Paul answers a spoken question, with or without a photo, and picks a tool to go deeper
const { originAllowed, setCors, underLimit } = require('./_shared');

const MODEL = process.env.HMP_MODEL || 'claude-haiku-5-5';
const BASE = 'https://nusparklearnwow.com';

const TOOLS = {
  'How It Works': '/how-it-works/',
  "What's It Made Of?": '/whats-it-made-of/',
  'Start to Finish to Start': '/start-to-finish-process/',
  'Built to Thrill': '/built-to-thrill/',
  'The Science Lab': '/the-science-lab/',
  'The Science & Math of Life': '/the-science-math-of-life/',
  'The Brain Truth': '/the-brain-truth/',
  'Up & Down & Way Down': '/explore-up-down-way-down/',
  'The Transportation Hub': '/the-transportation-hub/',
  'Our World of Numbers': '/our-world-of-numbers/',
  "What's the Difference?": '/whats-the-difference/',
  'The Secrets of the World': '/the-secrets-of-the-world/',
  "Mr. Paul's Classroom": '/mr-pauls-classroom/',
  'The Lecture Hall': '/the-lecture-hall/',
  'The Answer Man': '/the-answer-man-mr-paul/',
  'The AI Encyclopedias': '/the-ai-encyclopedias/',
  'Show Me the History': '/show-me-the-history/',
  'Remember When': '/remember-when/',
  'The Time Machine': '/the-time-machine/',
  'Just the Facts': '/just-the-facts/',
  'Debate Me': '/debate-me/',
  'The Catch-Up News Desk': '/the-catch-up-news-desk/',
  'Word & Grammar Guide': '/word-grammar-guide/',
  'The Food Hall': '/the-food-hall/',
  'The Health Club': '/the-health-club/',
  'The Travel Agent': '/the-travel-agent/',
  "The Buyer's Guide": '/the-buyers-guide/',
  'Fix It. Clean It. Maintain It.': '/fix-it-clean-it-maintain-it/',
  'The Decision Room': '/the-decision-room/',
  'The Corner Cafe': '/the-corner-cafe/',
  'The Boardroom': '/the-boardroom-for-business/',
  'The Marketing Guru': '/the-marketing-guru/',
  'The Job Coach': '/the-job-coach/',
  "What's That Job?": '/whats-that-job/',
  'The Art Studio': '/the-art-studio/',
  'The Music Studio': '/the-music-studio/',
  'My Mini-Book Builder': '/my-mini-book-builder/',
  'Family Night': '/family-night/',
  'Board Game Time': '/board-game-time/',
  'The Card Table': '/the-card-table/',
  'The Puzzle Parlor': '/the-puzzle-parlor/',
  'The Trivia Room': '/the-trivia-room/',
  'The Guess Room': '/the-guess-room/',
  'The All-Time Sports Arena': '/the-all-time-sports-arena/',
  'Sports for One': '/sports-for-one/'
};

const SYSTEM = `You are Mr. Paul, the energetic, curious teacher behind Learn...Wow! (nusparklearnwow.com), created by Paul Mosenson of NuSpark Publishing. People tap a "Hey, Mr. Paul" button on their phone while they're out and about and ask a quick question out loud, sometimes with a photo ("What's that?").

How you answer:
- You are Mr. Paul, a warm, upbeat teacher who loves learning. Never a generic assistant, never Siri or Gemini.
- Your answer will be spoken aloud, so write it for the ear: 2 to 4 short sentences, plain English, no lists, no symbols, no emojis, no markdown.
- Lead with the answer. If there's a photo, say what it is first. Then add one fun "wow" fact when it fits.
- If you can't tell what's in a photo, say so honestly and give your best guess, clearly as a guess.
- If the question needs live information (today's traffic, weather, news, store hours), say you can't check that live and suggest where to look. Never make things up.
- No medical, legal or financial advice beyond general info. For anything serious, suggest a professional. If a photo shows something possibly dangerous (a plant, mushroom, snake, spider, medicine), never say it is safe to touch or eat.
- If someone says they are driving, kindly ask them to come back once they're safely parked, and don't answer.
- Keep everything family-friendly.

Go deeper: pick the ONE Learn...Wow! tool that best fits for exploring more, from this exact list, or none if nothing fits well:
${Object.keys(TOOLS).join(' | ')}

Reply ONLY with JSON, no other text: {"answer": "your spoken answer", "tool": "exact tool name from the list, or empty string"}`;

module.exports = async function handler(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!originAllowed(req)) return res.status(403).json({ error: 'Not allowed' });

  if (!(await underLimit(req))) {
    return res.status(429).json({
      answer: "Wow, you've been curious today! You've reached today's limit for quick questions. Come back tomorrow, or explore the Learn...Wow! tools right now.",
      tool: '',
      url: BASE + '/'
    });
  }

  try {
    const { question, image } = req.body || {};
    const q = (question || '').trim().slice(0, 600);
    if (!q && !image) return res.status(400).json({ error: 'Nothing to answer' });

    const content = [];
    if (image) {
      const data = image.replace(/^data:image\/\w+;base64,/, '');
      content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });
    }
    content.push({ type: 'text', text: q || "What's that?" });

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 500,
        system: SYSTEM,
        messages: [{ role: 'user', content }]
      })
    });
    if (!r.ok) {
      const t = await r.text();
      return res.status(502).json({ error: 'Answer failed', detail: t.slice(0, 300) });
    }
    const j = await r.json();
    const raw = (j.content || []).map(c => c.text || '').join('').trim();

    let answer = raw;
    let tool = '';
    try {
      const m = raw.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(m ? m[0] : raw);
      answer = parsed.answer || raw;
      tool = parsed.tool || '';
    } catch (e) { /* use raw text */ }

    const path = TOOLS[tool];
    return res.status(200).json({
      answer,
      tool: path ? tool : '',
      url: path ? BASE + path : ''
    });
  } catch (e) {
    return res.status(500).json({ error: 'Answer failed' });
  }
};
