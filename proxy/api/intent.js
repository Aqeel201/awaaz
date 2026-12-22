// Awaaz intent proxy (Vercel Hobby, free). Keys stay in Vercel env vars: GEMINI_API_KEY, GROQ_API_KEY.
// The app sends only the spoken sentence; nothing is stored or logged.
const TYPES = ['call', 'sms', 'whatsapp', 'alarm', 'reminder', 'open_app', 'search_google', 'search_youtube', 'torch', 'volume', 'wifi', 'bluetooth', 'weather', 'unknown'];

const PROMPT = `You turn one spoken command (Urdu, Roman Urdu, Hindi or English) for a phone assistant into JSON.
Reply with JSON only: {"type": one of ${TYPES.join('|')}, "contact"?: name, "message"?: text to send or remind, "time"?: "HH:MM" 24h, "app"?: app name, "query"?: search words (or "kal"/"aaj" for weather), "state"?: on|off|up|down|mute|max, "seconds"?: number of seconds for "X minute baad" timers/reminders, "level"?: volume percent 0-100}.
Use "unknown" if it is not one of these commands. Keep names and message text in the speaker's own words.`;

function parseJson(text) {
  try {
    const m = String(text).match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch {
    return null;
  }
}

async function gemini(text, key) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(key)}`;
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: PROMPT }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json', maxOutputTokens: 200 },
    }),
  });
  if (!r.ok) throw new Error(`gemini ${r.status}`);
  const j = await r.json();
  return parseJson(j?.candidates?.[0]?.content?.parts?.[0]?.text);
}

async function groq(text, key) {
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      temperature: 0,
      max_tokens: 400,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: text }],
    }),
  });
  if (!r.ok) throw new Error(`groq ${r.status}`);
  const j = await r.json();
  return parseJson(j?.choices?.[0]?.message?.content);
}

module.exports = async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 300) : '';
  if (!text) return res.status(400).json({ error: 'text missing' });
  const tries = [
    ['gemini', process.env.GEMINI_API_KEY, gemini],
    ['groq', process.env.GROQ_API_KEY, groq],
  ];
  for (const [provider, key, fn] of tries) {
    if (!key) continue;
    try {
      const intent = await fn(text, key);
      if (intent && TYPES.includes(intent.type)) return res.status(200).json({ provider, intent });
    } catch {
      /* try the next provider */
    }
  }
  return res.status(200).json({ provider: 'none', intent: { type: 'unknown' } });
};
module.exports.TYPES = TYPES;
