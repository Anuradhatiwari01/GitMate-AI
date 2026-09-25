# bugs.md — GitMate AI

Bugs and issues found by inspecting the code on 2026-09-25. Only B8 has a fix (local, not yet deployed). Everything else is open.

How evidence is labeled:
- **Verified** — checked by running something this session (TestClient, in-memory render, HTTP GET).
- **Code reading** — clear from the code, but not run in a browser.
- **Suspected** — possible, not reproduced.

Severity: Critical (main feature down for users), High (blocks work or big risk), Medium (wrong behavior users will hit), Low (minor).

Fix tasks are in [implementation_plan.md](implementation_plan.md).

---

## 1. Confirmed bugs

### B8 — Old AI model is no longer available on the free plan · Critical · Fixed locally, NOT deployed
- **Files:** `backend/app/services/ai_service.py:22`, `backend/app/routes/chat.py:28`
- **Evidence (Verified 2026-09-25):** a real request with the project's Groq key to `llama-3.3-70b-versatile` returned **404 `model_not_found`** ("does not exist or you do not have access to it"). Groq's models page lists this model as Enterprise tier / Contact Sales, and it is missing from the free-tier rate-limit table.
- **Effect:** every chat request fails. The backend turns the 404 into a 503, and the UI shows the generic "Unable to connect" bubble (B4). **The live site is very likely broken until the fix is deployed** — the production chat endpoint was not called to confirm, and Render might use a different key.
- **Fix applied (local, uncommitted):** switched to `openai/gpt-oss-120b` (Groq's recommended free-tier replacement), `MAX_TOKENS` 1024 → 2048, `reasoning_effort="low"`, `include_reasoning=False`. Verified with 3 real requests: all `finish_reason=stop`, ~2,000 prompt tokens, 200–400 completion tokens, ~1.4 s each. See [testing.md](testing.md).
- **Ongoing risk:** the model is still hardcoded, and Groq can change free-tier models again with little notice. Recommended follow-up: task P0-4 (model name from env var).
- **Still to do:** commit, push, and confirm Render redeploys; then send one message on the live site.

### B1 — Local development is broken without code edits · High
- **Files:** `frontend/src/services/chatApi.js:9`, `backend/app/main.py:40-42`
- **Evidence (Verified):** `BACKEND_URL` is hardcoded to `https://gitmate-ai.onrender.com`. CORS allows only `https://git-mate-ai-phi.vercel.app`. A CORS preflight from `http://localhost:5173` returned **400** with no `access-control-allow-origin` header (TestClient).
- **Effect:** `npm run dev` sends requests to the production backend, which rejects the localhost origin. A local backend is never used. Comments in `main.py:8` and `main.py:37-38` still say localhost is allowed.
- **Repro:** run `npm run dev`, send a message → error bubble; browser console shows a CORS error (browser part not run this session).
- **Proposed fix:** read `VITE_BACKEND_URL` with a localhost fallback; read allowed origins from an env var (e.g. `ALLOWED_ORIGINS`, comma-separated) with the Vercel URL as default. Fix the comments. Task P0-1.

### B2 — Fenced code without a language renders as inline code · Medium
- **File:** `frontend/src/components/ChatMessage.jsx:228-257`
- **Evidence (Verified in-memory render):** react-markdown 10.1.0 does not pass an `inline` prop, so `inline` is always `undefined`. A ```` ``` ```` block without a language has no `className`, so the code falls into the inline-code branch. The `pre` wrapper is also removed (`pre` returns a fragment).
- **Effect:** such blocks get a small inline pill style, no copy button, no language label. Because there is no `<pre>` and no `whitespace-pre` class, line breaks will likely collapse into one line (browser rendering not checked). The system prompt allows unlabeled fences ("```bash, ```text, ```"), so this can happen in real answers.
- **Proposed fix:** detect block code by the presence of a parent `pre` (or a newline in the content) instead of `inline`; render unlabeled blocks with `CodeHighlighter` as `text`. Task P4-1.

### B3 — Numbered lists show bullets instead of numbers · Medium-Low
- **File:** `frontend/src/components/ChatMessage.jsx:127-141`
- **Evidence (Verified in-memory render + code reading):** the custom `li` always renders a "•" and `ol` has no number style (Tailwind preflight removes list markers).
- **Effect:** step-by-step instructions (merge conflict steps, error fixes) lose their order numbers.
- **Proposed fix:** render numbers for `ol` items (e.g. `list-decimal` on `ol` and no custom bullet, or pass an index). Task P4-2.

### B4 — Real error messages are hidden from the user · Medium
- **Files:** `frontend/src/pages/ChatPage.jsx:147-161`, `frontend/src/components/ChatMessage.jsx:262-283`, `frontend/src/services/chatApi.js:38-40`
- **Evidence (Code reading):** `chatApi.js` builds a useful message from the backend `detail` (e.g. rate limit). `ChatPage` uses `catch { ... }` without the error and always stores "Unable to connect to GitMate AI…". `ErrorBubble` always shows the title "Connection Error" and a Wi-Fi-off icon.
- **Effect:** a rate limit, a Groq outage, or a 422 all look like a network problem. The network message in `chatApi.js` mentions "port 8000", which is wrong in production (not shown today because of this bug).
- **Proposed fix:** use `err.message` in the error bubble, choose the title by error type, update the port text. Task P2-5.

### B5 — Groq call blocks the server event loop · Medium
- **Files:** `backend/app/routes/chat.py:33,65`, `backend/app/services/ai_service.py:72-81`
- **Evidence (Code reading):** the route is `async def`, but it calls the synchronous Groq client directly. FastAPI does not move this to a thread.
- **Effect:** while one Groq request is waiting, that worker cannot serve other requests, including `/health`. Real impact under load was **not measured**.
- **Proposed fix:** use `AsyncGroq` with `await`, or make the route a plain `def` so FastAPI runs it in a threadpool. Task P2-1.

### B6 — One global loading state for all chats · Low
- **Files:** `frontend/src/pages/ChatPage.jsx:63`, `frontend/src/components/ChatWindow.jsx:152`
- **Evidence (Code reading):** `isLoading` is not tied to a chat. If you switch chats while waiting, the typing indicator appears in the other chat, and the input is disabled everywhere. The reply still goes to the correct chat.
- **Proposed fix:** track the loading chat id and show the indicator only there. Task P2-6.

### B7 — Reply is silently lost if its chat is deleted mid-request · Low
- **File:** `frontend/src/pages/ChatPage.jsx:134-146`
- **Evidence (Code reading):** the reply is added with `prev.map(s => s.id === chatId ? ... : s)`. If the chat was deleted or history was cleared, no session matches and the reply is dropped with no message.
- **Impact:** small; arguably expected. Documented so it is not "rediscovered" as a new bug. Task P2-6.

---

## 2. Security issues (confirmed)

### S1 — Clients can send `system` messages · Medium
- **File:** `backend/app/schemas/chat.py:16`
- **Evidence (Verified):** a request with `role: "system"` passed validation and reached the AI service.
- **Effect:** anyone calling the API can add their own system instructions and override the GitMate scope and safety rules, using the project's Groq key as a free general LLM.
- **Proposed fix:** allow only `user` and `assistant` from clients. The frontend never sends `system`. Task P1-1.

### S2 — No input size or count limits · Medium-High
- **File:** `backend/app/schemas/chat.py:21-39`
- **Evidence (Verified):** a 200,000-character message passed validation. There is no limit on number of messages. Whitespace-only content is accepted.
- **Effect:** large requests cost Groq tokens or fail on the model context limit (then return a generic 503).
- **Proposed fix:** `max_length` on content, max number of messages, strip whitespace. Values need decision D4. Task P1-2.

### S3 — No rate limiting or authentication on a public endpoint · Medium
- **Evidence (Code reading):** no middleware, no auth, no limiter. The endpoint uses the owner's Groq key.
- **Effect:** anyone can script calls and use up the Groq quota; normal users then get 503 errors.
- **Proposed fix:** per-IP rate limit (e.g. `slowapi`) — needs decision D4. Task P1-3.

### S4 — Error text reveals server setup · Low
- **File:** `backend/app/services/ai_service.py:60-63`
- **Evidence (Verified):** with no key, the public 503 says "Please set GROQ_API_KEY in backend/.env".
- **Proposed fix:** log the detail on the server, return a generic message to clients. Task P1-4.

### S5 — API docs are public in production · Low / decision
- **File:** `backend/app/main.py:32-33`
- **Evidence (Verified):** `https://gitmate-ai.onrender.com/docs` returned 200.
- **Note:** may be intentional for a portfolio project. Decision D3. Task P1-5.

### S6 — `allow_credentials=True` is not needed · Low
- **File:** `backend/app/main.py:47`
- **Evidence (Code reading):** the app uses no cookies or auth headers. Keeping credentials allowed widens the CORS surface for no benefit.
- **Proposed fix:** set to `False`. Task P1-6.

Checked and OK: `backend/.env` was never committed (`git log --all` shows no history for it). The frontend contains no API key.

---

## 3. Suspected issues (not reproduced)

| ID | Issue | Evidence | Files |
|---|---|---|---|
| X1 | Long chats may exceed the model context or the free-tier 8K tokens/minute limit and fail with a generic 503 | Full history is always sent; no trimming; system prompt alone is ~2,000 tokens (measured) | `ChatPage.jsx:129`, `ai_service.py:66-69` |
| X2 | Long answers may be cut at 2048 tokens with no notice | `MAX_TOKENS=2048` (shared with hidden reasoning); `finish_reason` not checked. Test answers used only 200–400 tokens | `ai_service.py:27, 83` |
| X3 | Cold start makes the first message very slow with no feedback | First `/health` took ~32 s in production; `fetch` has no timeout; UI only shows dots | `chatApi.js:28-34` |
| X4 | Double send if two sends fire in the same tick | `isLoading` guard reads a closure value; state updates are async | `ChatPage.jsx:81` |
| X5 | Theme hook can crash where localStorage is blocked | `localStorage` used without try/catch | `useTheme.js:11, 23` |
| X6 | Chat history can silently stop saving when storage is full | Write errors only `console.warn` | `useLocalStorage.js:37-40` |
| X7 | Delete-chat button may be hard to reach on touch screens | `opacity-0 group-hover:opacity-100` | `Sidebar.jsx:158` |
| X8 | Sidebar chat items cannot be opened by keyboard | Clickable `div` with no role or tabIndex | `Sidebar.jsx:140-151` |
| X9 | Delete chat and clear history act instantly with no confirm | No dialog | `Sidebar.jsx:155, 189` |
| X10 | Some language names may not match (e.g. `shell-session`) | Regex `language-(\w+)` stops at `-` | `ChatMessage.jsx:236` |
| X11 | Free-tier limits too small for a public app: 30 requests/min, 8K tokens/min, 1K requests/day, 200K tokens/day for `gpt-oss-120b`, shared by all visitors | Groq rate-limits page; ~2,200 tokens per request measured → roughly 3 messages/minute site-wide | `ai_service.py` (see S3) |

### AI behavior observations (from 3 real answers with `gpt-oss-120b`, 2026-09-25)
Small sample. Not bugs yet; re-check with the full eval set (P3-3).
- **Good:** error analyzer used "What happened? / Why? / Recommended solution"; commands were each explained; follow-up used context; undo-pushed-commit recommended `git revert` first.
- **A1 — internal label leaked:** one answer contained the heading "Solution (FORMAT E)". The prompt's format names are visible to users.
- **A2 — missing warning block:** the same answer mentioned `git reset --hard` + force push as a last resort in plain text, with no `⚠️ Warning` blockquote, which the prompt's Rule 2 requires.
- These answers used numbered lists and code inside list items, which hit B3.

---

## 4. Maintenance notes (not bugs)
- `backend/requirements.txt` is unpinned → production may install different versions than local.
- Unused files: `frontend/src/components/CodeBlock.jsx`, `frontend/src/assets/hero.png`, `react.svg`, `vite.svg`, `frontend/public/icons.svg`.
- `ChatWindow` docs list an `onOpenSidebar` prop that is passed but not used (`ChatPage.jsx:227`, `ChatWindow.jsx:44-64`).
- `frontend/README.md` is the Vite template. There is no root README.
- Two local virtualenvs (`backend/venv`, `backend/.venv`), both gitignored.
- A stale local build (`frontend/dist`, Aug 12) has a ~994 KB JS bundle, mostly from the full Prism highlighter.
- A new Groq client is created per request (small overhead).
- `SPEC.md` describes `Navbar.jsx` and light-theme code blocks that do not exist.
