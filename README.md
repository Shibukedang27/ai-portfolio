# AI Portfolio · Mithilesh Kodali

Three small, working GenAI apps with a hand-drawn cartoon look. Each one is live, and each folder has its own README.

| Project | What it shows | Live |
|---|---|---|
| [🦜 Parrot Pages](./parrot-pages) | **RAG chatbot**: PDF → chunks → embeddings → hybrid search (cosine + BM25) → answers that cite the page | https://parrot-pages.vercel.app |
| [🦊 Errand Fox](./errand-fox) | **Agentic AI workflow**: an LLM agent that plans, calls tools and streams every step live | https://errand-fox.vercel.app |
| [⚖️ Judge Jelly](./judge-jelly) | **LLM evaluation**: LLM-as-judge scoring with a position-bias guard, token F1, latency | https://judge-jelly.vercel.app |

**Stack:** vanilla JavaScript front ends, Node.js serverless functions on Vercel, Gemini API (OpenAI-compatible endpoint).

**Try them:** each site asks for a free Gemini API key first ([get one here](https://aistudio.google.com/apikey)). The key stays in your browser and is only sent with your own requests.

## Run locally
```bash
npm i -g vercel
cd parrot-pages   # or errand-fox / judge-jelly
vercel dev        # then open http://localhost:3000
```
