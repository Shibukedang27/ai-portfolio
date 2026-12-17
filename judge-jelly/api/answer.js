const { chat, readBody } = require('../lib/gateway');

const MODELS = ['google/gemini-2.5-flash-lite', 'google/gemini-2.5-flash'];

// POST { model, question, system? } -> { answer, ms, usage }
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { model, question, system } = readBody(req);
  if (!MODELS.includes(model)) return res.status(400).json({ error: 'Unknown model' });
  if (!question) return res.status(400).json({ error: 'question required' });
  const t0 = Date.now();
  try {
    const out = await chat(req, {
      model,
      max_tokens: 1200,
      messages: [
        { role: 'system', content: String(system || 'Answer correctly and briefly, in at most 3 sentences.').slice(0, 600) },
        { role: 'user', content: String(question).slice(0, 1200) },
      ],
    });
    const answer = (out.choices[0].message.content || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    res.status(200).json({ answer, ms: Date.now() - t0, usage: out.usage || null });
  } catch (e) {
    res.status(e.status === 401 ? 401 : 502).json({ error: e.message });
  }
};
