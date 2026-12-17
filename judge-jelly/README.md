# Judge Jelly ⚖️ — LLM evaluation playground

Two models answer the same test set; an LLM judge scores each answer against your reference.

**Live:** https://judge-jelly.vercel.app

## How it works
- Contestants: Gemini 2.5 Flash Lite vs Gemini 2.5 Flash (or the same model twice, to test consistency).
- **LLM-as-judge** (`gemini-2.5-flash`, temperature 0) scores correctness, completeness, faithfulness and clarity from 1 to 5 and picks a winner.
- **Position-bias guard:** A/B order is randomly swapped before judging and mapped back.
- **Token F1** against the reference as a model-free sanity check, plus real latency and output-token counts.
- Built-in test set includes a hallucination trap (a treaty that doesn't exist).

## Stack
Vanilla JS · serverless functions (`/api/answer`, `/api/judge`) · Gemini API, bring-your-own free key

Built by Mithilesh Kodali.
