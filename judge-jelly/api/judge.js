const { chat, readBody } = require('../lib/gateway');

const JUDGE = 'google/gemini-2.5-flash';
const RUBRIC = `You are a strict, fair grader for LLM answers.
Score each answer from 1 to 5 on:
- correctness: agrees with the reference answer (facts, numbers, names)
- completeness: covers what the question asks
- faithfulness: makes no claims beyond what is true; no made-up details
- clarity: short, plain and easy to follow
Judge only the content, not the length or style of the reference. Ignore which answer is first.
Reply with JSON only, no markdown:
{"A":{"correctness":n,"completeness":n,"faithfulness":n,"clarity":n,"why":"one short sentence"},
 "B":{"correctness":n,"completeness":n,"faithfulness":n,"clarity":n,"why":"one short sentence"},
 "winner":"A"|"B"|"tie"}`;

function parse(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) throw new Error('Judge did not return JSON');
  return JSON.parse(m[0]);
}

// POST { question, reference, a, b } -> scores
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { question, reference, a, b } = readBody(req);
  if (!question || !a || !b) return res.status(400).json({ error: 'question, a and b required' });
  // Randomise order so the judge can't favour position, then map back.
  const swap = Math.random() < 0.5;
  const [first, second] = swap ? [b, a] : [a, b];
  const user = `Question: ${String(question).slice(0, 1200)}
Reference answer: ${String(reference || '(none given — judge on general correctness)').slice(0, 1200)}

Answer A: ${String(first).slice(0, 2500)}

Answer B: ${String(second).slice(0, 2500)}`;
  const t0 = Date.now();
  try {
    const out = await chat(req, {
      model: JUDGE,
      temperature: 0,
      max_tokens: 900,
      messages: [{ role: 'system', content: RUBRIC }, { role: 'user', content: user }],
    });
    const j = parse(out.choices[0].message.content);
    const result = swap
      ? { A: j.B, B: j.A, winner: j.winner === 'A' ? 'B' : j.winner === 'B' ? 'A' : 'tie' }
      : { A: j.A, B: j.B, winner: j.winner };
    res.status(200).json({ ...result, swapped: swap, judge: JUDGE, ms: Date.now() - t0 });
  } catch (e) {
    res.status(e.status === 401 ? 401 : 502).json({ error: e.message });
  }
};
