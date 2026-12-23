# ARCHITECTURE — GitMate AI

How the system works today. This describes the current code, not a future design. Last verified: 2026-09-25.

Labels: **Verified** (read in code or checked this session), **Unverified** (cannot be seen from the repo).

## 1. System overview

```mermaid
flowchart LR
    U[User browser] -->|HTTPS| FE["React SPA<br/>Vercel<br/>git-mate-ai-phi.vercel.app"]
    FE -->|"POST /api/chat (JSON)"| BE["FastAPI<br/>Render<br/>gitmate-ai.onrender.com"]
    BE -->|"chat.completions.create"| G["Groq API<br/>openai/gpt-oss-120b"]
    FE <-->|read/write| LS[("Browser localStorage<br/>chats + theme")]
```

- The frontend only talks to the backend. The backend only talks to Groq. (Verified)
- There is no database. Chat history lives only in the user's browser. (Verified)
- The Groq API key exists only in the backend environment. (Verified: no key or `VITE_` variable in frontend code.)

## 2. Repository layout (actual)
```
GitMate AI/
├── SPEC.md                      original spec
├── backend/
│   ├── .env                     GROQ_API_KEY (gitignored, local only)
│   ├── requirements.txt         fastapi, uvicorn, pydantic, python-dotenv, groq (unpinned)
│   └── app/
│       ├── main.py              app, CORS, router, /health
│       ├── routes/chat.py       POST /api/chat
│       ├── schemas/chat.py      Message, ChatRequest, ChatResponse
│       ├── services/ai_service.py  Groq client call + error mapping
│       └── prompts/gitmate_prompt.py  SYSTEM_PROMPT
└── frontend/
    ├── index.html               loads Inter + JetBrains Mono from Google Fonts
    ├── vite.config.js           default React plugin only (no proxy, no env handling)
    ├── tailwind.config.js       darkMode: 'class'
    ├── .oxlintrc.json
    └── src/
        ├── main.jsx, App.jsx, index.css
        ├── pages/ChatPage.jsx
        ├── components/ ChatWindow, ChatMessage, ChatInput, Sidebar,
        │               SuggestionCard, ThemeToggle, CodeBlock (unused)
        ├── hooks/ useLocalStorage.js, useTheme.js
        ├── services/chatApi.js
        └── assets/ hero.png, react.svg, vite.svg (all unused)
```

## 3. Backend

### 3.1 App setup — `backend/app/main.py`
- `load_dotenv()` runs before other imports read env vars.
- FastAPI app, version `0.1.0`, docs at `/docs` and `/redoc`.
- CORS: `allow_origins=["https://git-mate-ai-phi.vercel.app"]`, `allow_credentials=True`, all methods and headers. Local origins are not allowed (B1). The module docstring and comments still say it allows `:5173`; that is out of date.
- Router from `routes/chat.py` mounted under `/api`.
- `python app/main.py` runs Uvicorn on `0.0.0.0:8000` with reload.

### 3.2 API contract

**`POST /api/chat`**

Request:
```json
{
  "messages": [
    { "role": "user", "content": "What is git rebase?" },
    { "role": "assistant", "content": "..." },
    { "role": "user", "content": "When should I avoid it?" }
  ]
}
```
Rules (from `schemas/chat.py` and `routes/chat.py`, covered by `backend/tests/test_chat.py`):
- `messages`: list, at least 1 item.
- `role`: `user` or `assistant`.
- `content`: string, stripped, at least 1 character. The newest message may have at most 8,000.
- Only the newest 20 messages / 12,000 characters are sent to the model; older ones are dropped.
- Rate limit per IP: 5/minute, 40/day.

Responses:
| Status | Body | When |
|---|---|---|
| 200 | `{ "response": "<markdown text>" }` | Success, or Groq returned empty text (fixed fallback message) |
| 422 | FastAPI validation error (`detail` is a list) | Schema invalid |
| 422 | `{ "detail": "<message>" }` | Newest message too long |
| 429 | `{ "detail": "<message>" }` | Visitor hit the rate limit |
| 503 | `{ "detail": "<message>" }` | Missing key, rate limit, connection error, Groq HTTP error, any other exception |

**`GET /health`** → `200 {"status": "ok", "service": "GitMate AI"}`.

**`GET /docs`, `GET /redoc`** → generated API docs (public in production, verified 200).

### 3.3 AI integration — `backend/app/services/ai_service.py`
- Reads `GROQ_API_KEY` on every request. If missing or equal to `your_groq_api_key_here`, raises `RuntimeError`.
- Builds `[{"role": "system", "content": SYSTEM_PROMPT}, *messages]`.
- Creates a new `Groq` client per request and calls `client.chat.completions.create(model="openai/gpt-oss-120b", messages, max_tokens=2048, temperature=0.4, reasoning_effort="low", include_reasoning=False)`.
- `gpt-oss-120b` is a reasoning model. Its hidden reasoning shares the `max_tokens` budget with the answer; `include_reasoning=False` keeps the reasoning out of the response. In tests, reasoning used 6–37 tokens and answers 200–400 tokens.
- History: until 2026-09-25 the model was `llama-3.3-70b-versatile`, which now returns 404 on the free tier (B8). Deployed via PR #1.
- Groq free-tier limits for this model: 30 requests/min, 8K tokens/min, 1K requests/day, 200K tokens/day (Groq docs, 2026-09-25). The system prompt is ~2,750 tokens per request (measured after the B9 fix; was ~2,000).
- The call is **synchronous** and runs inside the `async def chat` route, so it blocks the event loop while waiting (B5).
- Returns `choices[0].message.content.strip()`. `finish_reason` is not checked, so cut-off answers are returned as if complete.
- Logs token usage at INFO. No logging config is set, so INFO logs may not appear (Uvicorn default) — unverified.
- Error mapping: `RateLimitError`, `APIConnectionError`, `APIStatusError`, `Exception` → `RuntimeError(user message)` → route returns 503.

### 3.4 System prompt — `backend/app/prompts/gitmate_prompt.py`
One constant `SYSTEM_PROMPT` (~250 lines). Sections: scope (Git/GitHub/version control, judged by meaning; fixed refusal text), persona, **understanding user intent** (plain-language → Git concept map and a 3-step answer / clarify / refuse rule, added for B9), response formats A–E, destructive-command list and 4 rules, Markdown rules, context rules, prohibitions. The frontend depends on two prompt conventions:
- Warnings are blockquotes containing `⚠️` or `Warning:` → rendered as amber callouts.
- Code is in fenced blocks with a language label → rendered with highlight and copy. The prompt also allows fences with no label (```` ``` ````); these triggered B2 (fixed on branch `fix/frontend-confirmed-bugs`: they now render as `text` blocks).

## 4. Frontend

### 4.1 Component tree and state
```mermaid
flowchart TD
    App["App.jsx<br/>state: theme (useTheme), sidebarOpen"] --> TT[ThemeToggle]
    App --> CP["ChatPage.jsx<br/>state: sessions, activeChatId (localStorage)<br/>input, isLoading (memory)"]
    CP --> SB["Sidebar<br/>list, new, select, delete, clear"]
    CP --> CW["ChatWindow<br/>welcome screen or message feed"]
    CW --> SC[SuggestionCard x6]
    CW --> CM["ChatMessage<br/>Markdown, CodeHighlighter, ErrorBubble"]
    CW --> CI[ChatInput]
    CP -.calls.-> API["services/chatApi.js<br/>sendMessageToBackend()"]
```

### 4.2 Data shapes (from `ChatPage.jsx` comments and code)
```text
Session: { id: "chat-<ms>", title: string, messages: Message[], createdAt: number }
Message: { id: "msg-user-<ms>" | "msg-ai-<ms>" | "msg-error-<ms>",
           role: "user" | "assistant" | "error", content: string, timestamp: number }
```
- New sessions are added at the top of the list.
- `role: "error"` messages are saved in localStorage and shown in the chat, but filtered out before sending to the API (`toApiMessages`).

### 4.3 Persistence (browser localStorage)
| Key | Written by | Content |
|---|---|---|
| `gitmate_sessions` | `useLocalStorage` | Array of sessions (all messages) |
| `gitmate_active_id` | `useLocalStorage` | Active chat id, removed when `null` |
| `gitmate-theme` | `useTheme` | `"light"` or `"dark"` |
| `gitmate_chat_history`, `gitmate_sidebar_chats`, `gitmate_active_chat_id` | none (legacy) | Removed by `clearAllStorage()` |

Clear history removes the chat keys but not `gitmate-theme`. There is no size limit; write failures are logged with `console.warn` only.

### 4.4 Config
- `BACKEND_URL` is hardcoded to `https://gitmate-ai.onrender.com` in `chatApi.js:9`. Git history shows it used to be `import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'`; the commit message says it was hardcoded to work around a Vercel env issue.
- No `.env` files in `frontend/`. No Vite proxy.

## 5. Main request flow

```mermaid
sequenceDiagram
    participant U as User
    participant CP as ChatPage
    participant LS as localStorage
    participant API as chatApi.js
    participant BE as FastAPI /api/chat
    participant G as Groq

    U->>CP: Send text (Enter, button, or suggestion card)
    CP->>CP: If no active chat, create id + title
    CP->>LS: Save user message (via state effect)
    CP->>API: sendMessageToBackend(history without error msgs)
    API->>BE: POST /api/chat {messages}
    BE->>BE: Pydantic validation (422 on failure)
    BE->>G: system prompt + messages (blocking call)
    G-->>BE: completion
    BE-->>API: 200 {response} or 503 {detail}
    alt success
        API-->>CP: text
        CP->>LS: Save assistant message
    else any error
        API-->>CP: throws Error(detail)
        CP->>LS: Save generic "Unable to connect" error message (detail discarded)
    end
    CP->>U: Render Markdown
```

Notes:
- `isLoading` is one flag for the whole app, not per chat.
- There is no request timeout or cancel. With a Render cold start (~32 s observed on `/health`), the user sees the typing dots until the request ends.

## 6. External services
| Service | Use | Config |
|---|---|---|
| Groq API | LLM completions | `GROQ_API_KEY` env var on backend |
| Google Fonts | Inter, JetBrains Mono | `frontend/index.html` |
| Vercel | Hosts built frontend | Dashboard only (no `vercel.json`) |
| Render | Hosts backend | Dashboard only (no `render.yaml`/Procfile) |

## 7. Deployment
| Item | Value | Status |
|---|---|---|
| Frontend URL | https://git-mate-ai-phi.vercel.app | Verified (200) |
| Backend URL | https://gitmate-ai.onrender.com | Verified (`/health` 200) |
| Frontend build | Probably `npm run build` → `dist/`, root `frontend/` | Unverified (dashboard) |
| Backend start | Probably `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, root `backend/` | Unverified (dashboard) |
| Backend Python version | Unknown in production (local venv is 3.13.4, no `runtime.txt`) | Unverified |
| Render plan / cold start | First `/health` took ~32 s, then fast | Observed once; plan unverified |
| Env vars in production | `GROQ_API_KEY` on Render (required by code) | Presence inferred, not viewed |
| CI/CD | None in repo. Deploys likely triggered by Git push via dashboards | Unverified |

Changing the Vercel URL requires editing CORS in `main.py`. Changing the Render URL requires editing `chatApi.js`. Both are code changes today.
