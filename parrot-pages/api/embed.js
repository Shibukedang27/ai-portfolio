const { embed, readBody } = require('../lib/gateway');

// POST { texts: string[] } -> { vectors: number[][] }
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { texts } = readBody(req);
  if (!Array.isArray(texts) || !texts.length) return res.status(400).json({ error: 'texts[] required' });
  if (texts.length > 160) return res.status(400).json({ error: 'Max 160 chunks per document' });
  try {
    const clean = texts.map((t) => String(t).slice(0, 2000));
    const vectors = [];
    for (let i = 0; i < clean.length; i += 64) {
      vectors.push(...(await embed(req, clean.slice(i, i + 64))));
    }
    res.status(200).json({ vectors });
  } catch (e) {
    res.status(e.status === 401 ? 401 : 502).json({ error: e.message });
  }
};
