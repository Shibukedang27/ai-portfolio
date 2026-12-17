const { chat, readBody } = require('../lib/gateway');
const JOBS = require('../lib/jobs.json');

const MODEL = 'google/gemini-2.5-flash';
const MAX_STEPS = 8;

/* ---------------- tools the agent can use ---------------- */
const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'search_jobs',
      description: 'Search the job board. Returns short summaries (id, title, company, city, years, salary). Use simple keywords.',
      parameters: {
        type: 'object',
        properties: {
          keywords: { type: 'string', description: 'Words to match in title or skills, e.g. "rag python"' },
          city: { type: 'string', description: 'Optional city filter, e.g. Hyderabad' },
          max_years: { type: 'number', description: 'Optional: maximum years of experience required' },
        },
        required: ['keywords'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_job',
      description: 'Get the full details of one job by id, including all required skills and how to apply.',
      parameters: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'score_fit',
      description: "Compare the candidate's skills with a job's required skills. Returns matched skills, missing skills and a fit score.",
      parameters: {
        type: 'object',
        properties: {
          job_id: { type: 'string' },
          skills: { type: 'array', items: { type: 'string' }, description: "The candidate's skills" },
        },
        required: ['job_id', 'skills'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculator',
      description: 'Evaluate arithmetic exactly, e.g. "(900000-650000)/12". Use it for any money or date math.',
      parameters: { type: 'object', properties: { expression: { type: 'string' } }, required: ['expression'] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'save_note',
      description: "Save a finished piece of work to the user's notebook: a shortlist, a cover note, a study plan, a checklist.",
      parameters: {
        type: 'object',
        properties: { title: { type: 'string' }, content: { type: 'string', description: 'Plain text or simple markdown' } },
        required: ['title', 'content'],
      },
    },
  },
];

const norm = (s) => String(s || '').toLowerCase();

function runTool(name, args) {
  switch (name) {
    case 'search_jobs': {
      const words = norm(args.keywords).split(/[\s,]+/).filter(Boolean);
      let list = JOBS.map((j) => {
        const hay = norm([j.title, j.company, j.skills.join(' '), j.summary].join(' '));
        return { j, hits: words.filter((w) => hay.includes(w)).length };
      }).filter((x) => x.hits > 0);
      if (args.city) list = list.filter((x) => norm(x.j.city).includes(norm(args.city)) || norm(x.j.city) === 'remote');
      if (args.max_years != null) list = list.filter((x) => x.j.years_min <= args.max_years);
      list.sort((a, b) => b.hits - a.hits);
      return {
        count: list.length,
        jobs: list.slice(0, 6).map(({ j }) => ({
          id: j.id, title: j.title, company: j.company, city: j.city,
          years: `${j.years_min}-${j.years_max}`, salary_lpa: `${j.salary_min_lpa}-${j.salary_max_lpa}`,
        })),
      };
    }
    case 'get_job': {
      const j = JOBS.find((x) => x.id === args.id);
      return j || { error: 'No job with id ' + args.id };
    }
    case 'score_fit': {
      const j = JOBS.find((x) => x.id === args.job_id);
      if (!j) return { error: 'No job with id ' + args.job_id };
      const mine = (args.skills || []).map(norm);
      const has = (s) => mine.some((m) => m.includes(norm(s)) || norm(s).includes(m));
      const matched = j.skills.filter(has);
      const missing = j.skills.filter((s) => !has(s));
      return { job_id: j.id, title: j.title, score: Math.round((100 * matched.length) / j.skills.length), matched, missing };
    }
    case 'calculator': {
      const ex = String(args.expression || '');
      if (!/^[\d\s+\-*/().,%]+$/.test(ex)) return { error: 'Only numbers and + - * / ( ) are allowed' };
      try {
        // eslint-disable-next-line no-new-func
        const v = Function('"use strict";return (' + ex.replace(/,/g, '') + ')')();
        return { expression: ex, result: Math.round(v * 100) / 100 };
      } catch {
        return { error: 'Could not evaluate' };
      }
    }
    case 'save_note':
      return { saved: true, title: args.title };
    default:
      return { error: 'Unknown tool ' + name };
  }
}

const SYSTEM = `You are Errand Fox, a careful job-hunt agent for a student in Hyderabad.
Work in small steps:
1. First reply with a short plan (2-4 numbered steps) in plain text, and call your first tool in the same turn.
2. Use tools to get facts. Never invent jobs, companies, salaries or skills: only use what tools return.
3. Use the calculator for any arithmetic.
4. Save the useful output (shortlist, cover note, study plan) with save_note.
5. Finish with a short final answer (under 150 words) that says what you found and what the user should do next.
The job board is a demo dataset of sample listings; say so if the user asks where the jobs come from.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { goal, skills } = readBody(req);
  if (!goal) return res.status(400).json({ error: 'goal required' });

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  const send = (o) => res.write(JSON.stringify(o) + '\n');

  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: `Goal: ${String(goal).slice(0, 600)}\n\nMy skills: ${String(skills || 'not given').slice(0, 600)}` },
  ];

  try {
    for (let step = 1; step <= MAX_STEPS; step++) {
      const out = await chat(req, { model: MODEL, messages, tools: TOOLS, max_tokens: 900 });
      const msg = out.choices[0].message;
      const calls = msg.tool_calls || [];
      if (msg.content && msg.content.trim()) send({ type: calls.length ? 'think' : 'final', step, text: msg.content.trim() });
      if (!calls.length) {
        if (!msg.content) send({ type: 'final', step, text: 'Done.' });
        break;
      }
      messages.push({ role: 'assistant', content: msg.content || '', tool_calls: calls });
      for (const c of calls) {
        let args = {};
        try { args = JSON.parse(c.function.arguments || '{}'); } catch {}
        send({ type: 'tool', step, name: c.function.name, args });
        const result = runTool(c.function.name, args);
        send({ type: 'result', step, name: c.function.name, args, result });
        messages.push({ role: 'tool', tool_call_id: c.id, content: JSON.stringify(result) });
      }
      if (step === MAX_STEPS) send({ type: 'final', step, text: 'I hit my step limit. Here is what I have so far; check the notebook.' });
    }
  } catch (e) {
    send({ type: 'error', text: e.message });
  }
  res.end();
};
