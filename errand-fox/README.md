# Errand Fox 🦊 — an agentic AI workflow you can watch

Give the agent a goal. It plans, calls tools, reads results, decides the next step and saves its work, streaming every step live.

**Live:** https://errand-fox.vercel.app

## How it works
- Agent loop (max 8 steps) in a Vercel serverless function using OpenAI-style **tool calling** on the Gemini API (`gemini-2.5-flash`, OpenAI-compatible endpoint).
- Tools: `search_jobs`, `get_job`, `score_fit` (skill-gap matching), `calculator` (exact maths, no LLM arithmetic), `save_note`.
- Steps stream to the browser as **NDJSON**; the UI animates the fox to each tool and renders tool results as tables and meters.
- The job board is a built-in demo dataset of 12 sample listings (`lib/jobs.json`) so runs are repeatable.

## Stack
Vanilla JS · Node serverless function (`/api/agent`) · Gemini API, bring-your-own free key

Built by Mithilesh Kodali.
