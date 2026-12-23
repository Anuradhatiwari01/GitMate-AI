# bugs.md — GitMate AI

Bugs and issues found by inspecting the code on 2026-09-25.
- **Fixed and deployed:** B8 (user confirmed production works).
- **Fixed and on `main` (commit `a09857b`; live deploy not checked):** B2, B3, B4, B6, B7, B9.
- **Fixed in code 2026-12-23, not deployed:** S1, S2, S3.
- Everything else is open.

How evidence is labeled:
- **Verified** — checked by running something this session (TestClient, in-memory render, HTTP GET).
- **Code reading** — clear from the code, but not run in a browser.
- **Suspected** — possible, not reproduced.

Severity: Critical (main feature down for users), High (blocks work or big risk), Medium (wrong behavior users will hit), Low (minor).

Fix tasks are in [implementation_plan.md](implementation_plan.md).

---

## 1. Confirmed bugs

### B8 — Old AI model is no longer available on the free plan · Critical · FIXED (deployed, PR #1)
- **Files:** `backend/app/services/ai_service.py:22`, `backend/app/routes/chat.py:28`
- **Evidence (Verified 2026-09-25):** a real request with the project's Groq key to `llama-3.3-70b-versatile` returned **404 `model_not_found`** ("does not exist or you do not have access to it"). Groq's models page lists this model as Enterprise tier / Contact Sales, and it is missing from the free-tier rate-limit table.
- **Effect:** every chat request fails. The backend turns the 404 into a 503, and the UI shows the generic "Unable to connect" bubble (B4). **The live site is very likely broken until the fix is deployed** — the production chat endpoint was not called to confirm, and Render might use a different key.
- **Fix:** switched to `openai/gpt-oss-120b` (Groq's recommended free-tier replacement), `MAX_TOKENS` 1024 → 2048, `reasoning_effort="low"`, `include_reasoning=False`. Verified with 3 real requests: all `finish_reason=stop`, ~2,000 prompt tokens, 200–400 completion tokens, ~1.4 s each. See [testing.md](testing.md).
- **Ongoing risk:** the model is still hardcoded, and Groq can change free-tier models again with little notice. Recommended follow-up: task P0-4 (model name from env var).
- **Deployed:** merged in PR #1 (`aa88bad`). The user confirmed production chat works (2026-09-25).

### B9 — Plain-language Git questions were refused as off-topic · Medium · FIXED (on main)
- **File:** `backend/app/prompts/gitmate_prompt.py`
- **Report:** the user asked "in my creative problem solving, i am learning 4 places where a working file exists at a production level, what are those 4 places" and got the fixed refusal. Adding "local repository, remote repository" made it answer correctly.
- **Evidence (Verified 2026-09-25):** with the old prompt, the exact question was refused **3 out of 3** times (real `gpt-oss-120b` calls, same settings as the app). Other plain-language questions (save a checkpoint, same line edited, put work aside) were answered, so the model was not rejecting all non-Git wording. It rejected a question whose framing ("creative problem solving", "production level", "working file") sounded non-Git and had no Git words.
- **Root cause:** the prompt opened with "Your domain is Git and GitHub ONLY. If a user asks anything outside this domain, respond with: ..." and repeated "Do NOT answer questions outside Git and GitHub", but gave **no guidance on how to decide** what is in the domain. The model judged by surface vocabulary.
- **Fix:** new `UNDERSTANDING USER INTENT` section: maps common plain-language phrasings to Git concepts; a 3-step rule (clear Git meaning → answer and name the Git terms; possible Git meaning → answer the Git side or ask one question; no Git meaning → refuse); framing words alone never make a question off-topic; explicit guard against over-inferring general coding questions. The top-of-prompt scope line and the prohibition were reworded to match.
- **Verified after fix:** 16-request eval (see [testing.md](testing.md)): screenshot question answered correctly 3/3; 5 other plain-language questions answered; 3 Git-term regressions kept their formats; 4 off-topic questions (poem, geography, Python, cooking) still refused.
- **Cost:** the system prompt grew from ~2,000 to ~2,750 tokens per request (about +38%). On the free tier (8K tokens/minute) that means roughly 2–3 messages per minute site-wide instead of ~3 (X11).

### B1 — Local development is broken without code edits · High
- **Files:** `frontend/src/services/chatApi.js:9`, `backend/app/main.py:40-42`
- **Evidence (Verified):** `BACKEND_URL` is hardcoded to `https://gitmate-ai.onrender.com`. CORS allows only `https://git-mate-ai-phi.vercel.app`. A CORS preflight from `http://localhost:5173` returned **400** with no `access-control-allow-origin` header (TestClient).
- **Effect:** `npm run dev` sends requests to the production backend, which rejects the localhost origin. A local backend is never used. Comments in `main.py:8` and `main.py:37-38` still say localhost is allowed.
- **Repro:** run `npm run dev`, send a message → error bubble; browser console shows a CORS error.
- **Also affects Vercel preview deployments (Verified 2026-09-25):** each branch/PR preview gets its own URL (e.g. `https://git-mate-<hash>-anuradha-tiwaris-projects.vercel.app`). The live backend rejected that origin's preflight with 400, so chat never works on preview links. The fix should allow a tight pattern for this project's preview URLs only.
- **Note:** the root `README.md` (added 2026-09-25) tells users to set `VITE_BACKEND_URL` in `frontend/.env`. That has no effect until this bug is fixed.
- **Proposed fix:** read `VITE_BACKEND_URL` with a localhost fallback; read allowed origins from an env var (e.g. `ALLOWED_ORIGINS`, comma-separated) with the Vercel URL as default. Fix the comments. Task P0-1.

### B2 — Fenced code without a language renders as inline code · Medium · FIXED (on main)
- **File:** `frontend/src/components/ChatMessage.jsx:228-257`
- **Evidence (Verified in-memory render):** react-markdown 10.1.0 does not pass an `inline` prop, so `inline` is always `undefined`. A ```` ``` ```` block without a language has no `className`, so the code falls into the inline-code branch. The `pre` wrapper is also removed (`pre` returns a fragment).
- **Effect:** such blocks get a small inline pill style, no copy button, no language label. Because there is no `<pre>` and no `whitespace-pre` class, line breaks will likely collapse into one line (browser rendering not checked). The system prompt allows unlabeled fences ("```bash, ```text, ```"), so this can happen in real answers.
- **Fix (P4-1):** the `code` renderer treats content as a block when it has a `language-*` class **or contains a newline** (fenced blocks always end in one; inline code never has one). Unlabeled blocks now render with `CodeHighlighter` labelled `text`. Verified in the browser: 2-line unlabeled block shows as a block with Copy and both lines; inline code unchanged.

### B3 — Numbered lists show bullets instead of numbers · Medium-Low · FIXED (on main)
- **File:** `frontend/src/components/ChatMessage.jsx:127-141`
- **Evidence (Verified in-memory render + code reading):** the custom `li` always renders a "•" and `ol` has no number style (Tailwind preflight removes list markers).
- **Effect:** step-by-step instructions (merge conflict steps, error fixes) lose their order numbers.
- **Fix (P4-2):** markers now come from CSS (`list-decimal` on `ol`, `list-disc` on `ul`, indigo `marker:` color); the custom "•" span was removed; `ol` passes `start` through. Verified in the browser: computed `list-style-type` is `decimal` for `ol` and `disc` for `ul`.

### B4 — Real error messages are hidden from the user · Medium · FIXED (on main)
- **Files:** `frontend/src/pages/ChatPage.jsx:147-161`, `frontend/src/components/ChatMessage.jsx:262-283`, `frontend/src/services/chatApi.js:38-40`
- **Evidence (Code reading):** `chatApi.js` builds a useful message from the backend `detail` (e.g. rate limit). `ChatPage` uses `catch { ... }` without the error and always stores "Unable to connect to GitMate AI…". `ErrorBubble` always shows the title "Connection Error" and a Wi-Fi-off icon.
- **Effect:** a rate limit, a Groq outage, or a 422 all look like a network problem. The network message in `chatApi.js` mentions "port 8000", which is wrong in production (not shown today because of this bug).
- **Fix (P2-5):** `chatApi.js` tags errors with `kind` = `network` or `server`; `ChatPage` stores `err.message` and `errorKind`; `ErrorBubble` shows "Connection Error" (Wi-Fi icon) or "Something Went Wrong" (warning icon). 422 list details show a generic "Request failed with status 422." instead of raw JSON. Network text no longer mentions port 8000. Old saved errors (no `errorKind`) still show as "Connection Error". Verified in the browser with a mocked `fetch` for 503, 422, network failure, and a non-JSON 200.
- **Side effect to know:** the backend's 503 text is now visible to users. If `GROQ_API_KEY` is ever missing in production, users will see "Please set GROQ_API_KEY in backend/.env" (S4).

### B5 — Groq call blocks the server event loop · Medium
- **Files:** `backend/app/routes/chat.py:33,65`, `backend/app/services/ai_service.py:72-81`
- **Evidence (Code reading):** the route is `async def`, but it calls the synchronous Groq client directly. FastAPI does not move this to a thread.
- **Effect:** while one Groq request is waiting, that worker cannot serve other requests, including `/health`. Real impact under load was **not measured**.
- **Proposed fix:** use `AsyncGroq` with `await`, or make the route a plain `def` so FastAPI runs it in a threadpool. Task P2-1.

### B6 — One global loading state for all chats · Low · FIXED (on main)
- **Files:** `frontend/src/pages/ChatPage.jsx:63`, `frontend/src/components/ChatWindow.jsx:152`
- **Evidence (Code reading):** `isLoading` is not tied to a chat. If you switch chats while waiting, the typing indicator appears in the other chat, and the input is disabled everywhere. The reply still goes to the correct chat.
- **Fix (P2-6):** `isLoading` replaced by `loadingChatIds` (array of chat ids waiting for a reply). The typing indicator and input lock apply only to the active chat if it is waiting; other chats stay usable and can send in parallel. Verified in the browser: while chat A waited, chat B showed no dots and an enabled input; the reply landed in chat A only.
- **Note:** sending in several chats at once means more parallel Groq calls against the free-tier per-minute limit (X11).

### B7 — Reply is silently lost if its chat is deleted mid-request · Low · RESOLVED (by design, on main)
- **File:** `frontend/src/pages/ChatPage.jsx:134-146`
- **Evidence (Code reading):** the reply is added with `prev.map(s => s.id === chatId ? ... : s)`. If the chat was deleted or history was cleared, no session matches and the reply is dropped with no message.
- **Resolution (P2-6):** dropping the reply is the intended behavior — the user deleted that conversation. A code comment now says so. Verified in the browser: deleting a chat mid-request keeps it deleted, the late reply is dropped, and no loading state gets stuck.

---

## 2. Security issues (confirmed)

### S1 — Clients can send `system` messages · Medium · FIXED in code 2026-12-23 (not deployed)
- **File:** `backend/app/schemas/chat.py:16`
- **Evidence (Verified):** a request with `role: "system"` passed validation and reached the AI service.
- **Effect:** anyone calling the API can add their own system instructions and override the GitMate scope and safety rules, using the project's Groq key as a free general LLM.
- **Fix:** only `user` and `assistant` are accepted; `system` → 422. Task P1-1.

### S2 — No input size or count limits · Medium-High · FIXED in code 2026-12-23 (not deployed)
- **File:** `backend/app/schemas/chat.py:21-39`
- **Evidence (Verified):** a 200,000-character message passed validation. There is no limit on number of messages. Whitespace-only content is accepted.
- **Effect:** large requests cost Groq tokens or fail on the model context limit (then return a generic 503).
- **Fix:** whitespace is stripped and empty content rejected; newest message over 8,000 characters → 422 with a clear message; older history is trimmed to 20 messages / 12,000 characters instead of rejected, so long chats keep working. Task P1-2.
- **Remaining:** the raw request body size is not capped.

### S3 — No rate limiting or authentication on a public endpoint · Medium · FIXED in code 2026-12-23 (not deployed)
- **Evidence (Code reading):** no middleware, no auth, no limiter. The endpoint uses the owner's Groq key.
- **Effect:** anyone can script calls and use up the Groq quota; normal users then get 503 errors.
- **Fix:** `slowapi`, 5/minute and 40/day per IP, → 429. IP comes from `CF-Connecting-IP`, not the fakeable `X-Forwarded-For`. Task P1-3.
- **Remaining:** counts are in memory, so they reset when Render restarts or sleeps. Not verified that Render passes `CF-Connecting-IP`; without it all visitors would share one limit. Check after deploy.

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
| X1 | Long chats may exceed the model context or the free-tier 8K tokens/minute limit and fail with a generic 503 | Full history is always sent; no trimming; system prompt alone is ~2,750 tokens (measured after B9 fix) | `ChatPage.jsx:129`, `ai_service.py:66-69` |
| X2 | Long answers may be cut at 2048 tokens with no notice | `MAX_TOKENS=2048` (shared with hidden reasoning); `finish_reason` not checked. Test answers used only 200–400 tokens | `ai_service.py:27, 83` |
| X3 | Cold start makes the first message very slow with no feedback | First `/health` took ~32 s in production; `fetch` has no timeout; UI only shows dots | `chatApi.js:28-34` |
| X4 | Double send if two sends fire in the same tick | `isLoading` guard reads a closure value; state updates are async | `ChatPage.jsx:81` |
| X5 | Theme hook can crash where localStorage is blocked | `localStorage` used without try/catch | `useTheme.js:11, 23` |
| X6 | Chat history can silently stop saving when storage is full | Write errors only `console.warn` | `useLocalStorage.js:37-40` |
| X7 | Delete-chat button may be hard to reach on touch screens | `opacity-0 group-hover:opacity-100` | `Sidebar.jsx:158` |
| X8 | Sidebar chat items cannot be opened by keyboard | Clickable `div` with no role or tabIndex | `Sidebar.jsx:140-151` |
| X9 | Delete chat and clear history act instantly with no confirm | No dialog | `Sidebar.jsx:155, 189` |
| X10 | Some language names may not match (e.g. `shell-session`) | Regex `language-(\w+)` stops at `-` | `ChatMessage.jsx:236` |
| X11 | Free-tier limits too small for a public app: 30 requests/min, 8K tokens/min, 1K requests/day, 200K tokens/day for `gpt-oss-120b`, shared by all visitors | Groq rate-limits page; ~2,750 prompt tokens + ~200–450 answer tokens per request measured → roughly 2–3 messages/minute site-wide | `ai_service.py` (see S3) |

| X12 | Chat input can start very tall (200px) when empty on first load; shrinks to normal (~27px) after typing | Seen 2026-09-25 in the built-in browser pane while it was hidden — may be a test artifact (height measured before layout finished). `ChatInput` measures `scrollHeight` only when `value` changes. Not reproduced in a normal browser | `ChatInput.jsx:16-21` |
| X13 | Warning callouts show two warning icons | The callout adds an `AlertTriangle` icon, and the AI's text already starts with "⚠️". Seen in browser screenshot; cosmetic | `ChatMessage.jsx` blockquote renderer |

### AI behavior observations (from ~20 real answers with `gpt-oss-120b`, 2026-09-25)
Small sample. Not bugs yet; re-check with the full eval set (P3-3).
- **Good:** error analyzer used "What happened? / Why? / Recommended solution"; commands were each explained; follow-up used context; undo-pushed-commit recommended `git revert` first.
- **A1 — internal label leaked:** one answer contained the heading "Solution (FORMAT E)". The prompt's format names are visible to users.
- **A2 — missing warning block:** the same answer mentioned `git reset --hard` + force push as a last resort in plain text, with no `⚠️ Warning` blockquote, which the prompt's Rule 2 requires. **Seen again** after the B9 fix: the undo-pushed-commit answer listed `git reset --hard` and `git push --force-with-lease` under "Related commands" with only a short "should be avoided" note and no warning block.
- These answers used numbered lists and code inside list items, which hit B3.
- **A4 — assumption not stated:** for the ambiguous "What stages does my code go through before it reaches production?", the new prompt gave a reasonable Git answer (working directory → staging → local → remote), but did not say it was assuming a Git meaning, as the prompt's case 2 asks. A user who meant dev/staging/prod environments would not know they could ask again.

---

## 4. Maintenance notes (not bugs)
- `backend/requirements.txt` is unpinned → production may install different versions than local.
- Unused files: `frontend/src/components/CodeBlock.jsx`, `frontend/src/assets/hero.png`, `react.svg`, `vite.svg`, `frontend/public/icons.svg`.
- `ChatWindow` docs list an `onOpenSidebar` prop that is passed but not used (`ChatPage.jsx:227`, `ChatWindow.jsx:44-64`).
- `frontend/README.md` is the Vite template. A root `README.md` was added on 2026-09-25; its `VITE_BACKEND_URL` step does not work yet (B1), its clone command has a Markdown link inside a code block, and one heading is malformed (`##2.`).
- Two local virtualenvs (`backend/venv`, `backend/.venv`), both gitignored.
- A stale local build (`frontend/dist`, Aug 12) has a ~994 KB JS bundle, mostly from the full Prism highlighter.
- A new Groq client is created per request (small overhead).
- `SPEC.md` describes `Navbar.jsx` and light-theme code blocks that do not exist.
