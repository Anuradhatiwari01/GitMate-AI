# CLAUDE.md — GitMate AI

Guide for Claude Code sessions working in this repo. Keep it short and correct. Last verified: 2026-09-25.

## What this project is
GitMate AI is a chat assistant for Git and GitHub. It explains concepts and commands, analyzes pasted Git errors, and generates commands with explanations. A React frontend talks to a FastAPI backend. The backend adds a system prompt and calls the Groq API.

- Frontend (live): https://git-mate-ai-phi.vercel.app (Vercel)
- Backend (live): https://gitmate-ai.onrender.com (Render)
- Stage: deployed beta. Not production-hardened. See [STATUS.md](STATUS.md).

## Tech stack (verified from code and installed packages)
| Layer | Tech | Version installed locally |
|---|---|---|
| Frontend | React, Vite, Tailwind CSS 3, JavaScript (no TypeScript) | react 19.2.8, vite 8.2.1, tailwindcss 3.4.19 |
| Markdown | react-markdown + remark-gfm, react-syntax-highlighter (Prism) | react-markdown 10.1.0, react-syntax-highlighter 16.1.1 |
| Icons | lucide-react | 1.31.0 |
| Lint | oxlint (`.oxlintrc.json`) | — |
| Backend | Python, FastAPI, Uvicorn, Pydantic v2, python-dotenv | Python 3.13.4, fastapi 0.141.1, uvicorn 0.52.1, pydantic 2.13.4 |
| AI | Groq Python SDK, model `openai/gpt-oss-120b` (reasoning model; was `llama-3.3-70b-versatile`, removed from Groq free tier — B8) | groq 1.6.0 |

`backend/requirements.txt` is **unpinned**, so production versions may differ from the table.

## Important files
```
SPEC.md                               Original build spec (intent, not current truth)
backend/app/main.py                   FastAPI app, CORS, router mount, /health
backend/app/routes/chat.py            POST /api/chat
backend/app/rate_limit.py             Per-IP rate limit for /api/chat
backend/app/schemas/chat.py           Pydantic request/response models
backend/app/services/ai_service.py    The only place that calls Groq (model, max_tokens, temperature)
backend/app/prompts/gitmate_prompt.py SYSTEM_PROMPT (persona, formats A–E, safety rules)
frontend/src/services/chatApi.js      The only place that calls the backend (BACKEND_URL)
frontend/src/pages/ChatPage.jsx       Owns all chat state and send logic
frontend/src/components/ChatMessage.jsx  Markdown rendering, code blocks, warnings, error bubble
frontend/src/hooks/useLocalStorage.js    Chat persistence + storage keys
frontend/src/hooks/useTheme.js           Light/dark theme
```

## Setup and commands
Backend (Windows PowerShell shown; the repo has local `venv/` and `.venv/`, both gitignored):
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Backend needs `backend/.env` with one variable: `GROQ_API_KEY`. Never print or commit its value.
API docs run at `/docs` and `/redoc`.

Frontend:
```bash
cd frontend
npm install
npm run dev      # Vite dev server, default http://localhost:5173
npm run build
npm run lint     # oxlint
npm run preview
```

**Local development does not work out of the box** (bug B1 in [bugs.md](bugs.md)):
- `frontend/src/services/chatApi.js` hardcodes the production backend URL.
- `backend/app/main.py` only allows the Vercel origin in CORS, so `http://localhost:5173` is rejected.
To work locally you must temporarily point `BACKEND_URL` to `http://localhost:8000` and add `http://localhost:5173` to `ALLOWED_ORIGINS`. Do not commit those edits. The real fix is task P0-1 in [implementation_plan.md](implementation_plan.md).

Backend tests: `cd backend`, `pip install -r requirements-dev.txt`, `python -m pytest`. No frontend tests. See [testing.md](testing.md).

## Conventions seen in the code
- Files start with a docstring or block comment that explains the file's purpose.
- Sections are split with comment dividers like `# ── Section ───` and `// ── Section ───`.
- Backend: routes stay thin; all Groq access goes through `services/ai_service.py`; errors from the AI layer are raised as `RuntimeError` with a user-safe message and turned into HTTP 503 in the route.
- Prompt text lives only in `prompts/gitmate_prompt.py`.
- Frontend: function components and hooks; all backend calls go through `chatApi.js`; state lives in `ChatPage.jsx` and is passed down as props; styling is Tailwind utility classes with `dark:` variants (`darkMode: 'class'`).
- Plain JavaScript/JSX, 2-space indent, single quotes in JS. Python uses 4 spaces and type hints.

## Rules for safe changes
- Read [bugs.md](bugs.md) and [implementation_plan.md](implementation_plan.md) before changing behavior. Use the IDs (B#, S#, P#-#) in commits and docs.
- Keep changes small. Do not refactor unrelated code.
- Never put `GROQ_API_KEY` or any secret in the frontend, in docs, in logs, or in commits. `.env` is gitignored in `backend/.gitignore`.
- Do not call the real Groq API in tests. Mock `get_gitmate_response` or the Groq client.
- The project is on Groq's **free tier**. Before changing the model, check it is in Groq's free-tier rate-limit table. Real test calls use the shared daily quota (1K requests/day), so keep them few and short.
- Prompt changes affect every answer. Keep the destructive-command safety rules. After a prompt change, run the manual AI checks in [testing.md](testing.md).
- Do not change the production URLs or CORS origin without the user's approval; that breaks the live site.
- Never say tests passed unless you ran them in this session. Report failures with output.
- After any change, update [STATUS.md](STATUS.md), and update [FEATURES.md](FEATURES.md), [bugs.md](bugs.md), or [ARCHITECTURE.md](ARCHITECTURE.md) if the change affects them.

## Other docs
- [PRD.md](PRD.md) — product goals, requirements, non-goals, open decisions
- [FEATURES.md](FEATURES.md) — feature inventory and status
- [ARCHITECTURE.md](ARCHITECTURE.md) — how the system actually works, API contract, diagrams
- [bugs.md](bugs.md) — confirmed bugs, security issues, suspected issues
- [testing.md](testing.md) — test status, gaps, smoke checklist
- [implementation_plan.md](implementation_plan.md) — prioritized roadmap
- [STATUS.md](STATUS.md) — current state, next task
- [SPEC.md](SPEC.md) — original specification (some parts differ from the code; see FEATURES.md)
- [README.md](README.md) — user-facing overview and setup (added by the owner). Its `VITE_BACKEND_URL` step does not work until B1 is fixed.
- `frontend/README.md` is the untouched Vite template. It does not describe this project.
