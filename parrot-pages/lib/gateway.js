// Tiny client for Google's Gemini API (OpenAI-compatible endpoint).
// Bring-your-own-key: the visitor pastes a free Gemini key in the page; it is sent with each
// request in the x-gemini-key header and is never stored on the server.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/openai';

function key(req) {
  return (req && req.headers && req.headers['x-gemini-key']) || process.env.GEMINI_API_KEY;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, body, req) {
  const k = key(req);
  if (!k) {
    const e = new Error('Add your free Gemini API key at the top of the page first.');
    e.status = 401;
    throw e;
  }
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(BASE + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const text = await r.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }
    if (r.ok) return data;
    // Free-tier rate limit: wait and retry a couple of times.
    if (r.status === 429 && attempt < 2) { await sleep(4000 * (attempt + 1)); continue; }
    let msg = (Array.isArray(data) ? data[0] : data);
    msg = (msg && msg.error && (msg.error.message || msg.error)) || text.slice(0, 300);
    if (r.status === 400 && /api key/i.test(String(msg))) msg = 'That Gemini API key was not accepted. Check it and paste it again.';
    if (r.status === 429) msg = 'Gemini free-tier rate limit hit. Wait a minute and try again.';
    const e = new Error(String(msg));
    e.status = r.status;
    throw e;
  }
}

// Model ids are written like "google/gemini-2.5-flash"; the Gemini API wants "gemini-2.5-flash".
const bare = (m) => String(m).replace(/^google\//, '');

async function chat(req, { model, messages, tools, max_tokens = 700, temperature = 0.2 }) {
  const body = { model: bare(model), messages, max_tokens, temperature };
  if (/2\.5-flash/.test(model)) body.reasoning_effort = 'none'; // no hidden "thinking" tokens: faster and cheaper
  if (tools) body.tools = tools;
  return call('/chat/completions', body, req);
}

async function embed(req, inputs, model = 'gemini-embedding-001') {
  const data = await call('/embeddings', { model, input: inputs }, req);
  return data.data.map((d) => d.embedding);
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

module.exports = { chat, embed, readBody };
