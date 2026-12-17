const { chat, readBody } = require('../lib/gateway');

const SYSTEM = `You are Polly, a careful assistant that answers ONLY from the document excerpts you are given.
Rules:
- Use only facts inside the excerpts. Never use outside knowledge.
- After every sentence that uses a fact, cite the excerpt like [p.3] using the page number shown.
- If the excerpts do not contain the answer, reply exactly: "The document doesn't say that." and suggest what to ask instead.
- Be short and plain: 1-4 sentences or a short list.`;

// POST { question, contexts: [{page, text}], history: [{role, content}] }
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { question, contexts = [], history = [] } = readBody(req);
  if (!question) return res.status(400).json({ error: 'question required' });
  const ctx = contexts
    .slice(0, 6)
    .map((c, i) => `[Excerpt ${i + 1} | p.${c.page}]\n${String(c.text).slice(0, 1800)}`)
    .join('\n\n');
  const messages = [
    { role: 'system', content: SYSTEM },
    ...history.slice(-4).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: String(m.content).slice(0, 1500) })),
    { role: 'user', content: `Document excerpts:\n\n${ctx}\n\nQuestion: ${String(question).slice(0, 800)}` },
  ];
  const t0 = Date.now();
  try {
    const out = await chat(req, { model: 'google/gemini-2.5-flash-lite', messages, max_tokens: 500 });
    res.status(200).json({
      answer: out.choices[0].message.content,
      ms: Date.now() - t0,
      usage: out.usage || null,
    });
  } catch (e) {
    res.status(e.status === 401 ? 401 : 502).json({ error: e.message });
  }
};
