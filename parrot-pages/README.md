# Parrot Pages 🦜 — chat with a PDF, with page citations

A RAG (retrieval-augmented generation) chatbot. Upload a PDF and ask questions; answers only use your document and cite the page.

**Live:** https://parrot-pages.vercel.app

## How it works
1. **Read** – pdf.js extracts text page by page in the browser.
2. **Chunk** – sentence-aware ~700-char chunks with 120-char overlap, tagged with page numbers.
3. **Embed** – `gemini-embedding-001` via the Gemini API; vectors kept in an in-memory store.
4. **Retrieve** – hybrid search: cosine similarity (72%) + BM25 keyword score (28%), top 5 chunks.
5. **Generate** – `google/gemini-2.5-flash-lite` answers only from retrieved chunks, cites `[p.N]`, and says "The document doesn't say that." when the answer isn't there.

Falls back to keyword-only (BM25) search if embeddings are unavailable.

## Stack
Vanilla JS + pdf.js · Vercel serverless functions (`/api/embed`, `/api/answer`) · Gemini API, bring-your-own free key (kept in the visitor's browser, never stored server-side)

Built by Mithilesh Kodali.
