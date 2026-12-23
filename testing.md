# testing.md — GitMate AI

Last updated: 2026-12-23.

## 1. Current state (evidence-based)
- **Test files:** `backend/tests/test_chat.py` (10 tests, passed 2026-12-23, Groq mocked). None for the frontend.
- **Run:** `cd backend`, `pip install -r requirements-dev.txt`, `python -m pytest`.
- **Test frameworks:** pytest (`backend/requirements-dev.txt`). No Vitest, Jest, or Playwright in `package.json`.
- **CI:** none. No `.github/workflows/`.
- **Lint:** `oxlint` via `npm run lint` (config `frontend/.oxlintrc.json`). No Python linter or formatter configured.
- **Coverage:** `/api/chat` route only; not measured.
- **AI quality:** never measured. No eval prompts or scripts.

## 2. What was run during the 2026-09-25 inspection
These were one-off checks, not a test suite. They are listed so nobody mistakes them for passing tests.

| Check | How | Result |
|---|---|---|
| Frontend lint | `npx oxlint` in `frontend/` | Exit 0, no findings |
| `/health` | FastAPI `TestClient`, `GROQ_API_KEY` blanked | 200 |
| Empty `messages` | TestClient | 422 |
| Empty `content` | TestClient | 422 |
| Whitespace-only content | TestClient | Accepted (reached AI service → 503 because no key) |
| Client `role: "system"` | TestClient | Accepted (S1) |
| 200,000-char content | TestClient | Accepted (S2) |
| CORS preflight from `http://localhost:5173` | TestClient `OPTIONS` | 400 (B1) |
| CORS preflight from Vercel origin | TestClient `OPTIONS` | 200 |
| Markdown: unlabeled code fence, ordered list | In-memory `renderToStaticMarkup` with react-markdown 10.1.0 | `inline` undefined, no className (B2); bullets in `ol` (B3) |
| Production `/health` | `curl` GET | 200 after ~32 s (first call) |
| Production `/docs` | `curl` GET | 200 |
| Production frontend | `curl` GET | 200 |

Not run in that pass: `npm run build`, the app in a browser, mobile testing.

### Real Groq checks for the model switch (2026-09-25, session 2)
One-off script using the local `.env` key (4 requests total). Not an automated test.
| Check | Result |
|---|---|
| `llama-3.3-70b-versatile`, tiny request | **404 `model_not_found`** (B8 confirmed) |
| `gpt-oss-120b`, pasted non-fast-forward error | `finish_reason=stop`, 1,993 prompt + 199 completion tokens, 1.3 s. Followed Format A. |
| `gpt-oss-120b`, "undo my last pushed commit" | `finish_reason=stop`, 1,983 + 381 tokens, 1.4 s. Recommended `git revert`. Issues A1, A2 in bugs.md. |
| `POST /api/chat` via TestClient (real app code, 3-turn follow-up) | 200; answer used the "branch" context; each command explained |

Not checked then: the live production chat, long conversations, the free-tier rate limits under load. After PR #1 was deployed, the user confirmed production chat works (2026-09-25).

### Frontend bug-fix checks (2026-09-25, branch `fix/frontend-confirmed-bugs`)
Manual checks in the built-in browser against the Vite dev server. Test chats were loaded into localStorage, and `window.fetch` was replaced in the page with a mock, so **no backend or Groq calls were made**. Not an automated test.
| Check | Result |
|---|---|
| `npx oxlint` | Exit 0 |
| `npm run build` | Success (existing >500 kB chunk warning) |
| B2: unlabeled 2-line ```` ``` ```` block | Rendered as a block labelled `text`, Copy button, both lines kept |
| B2: inline code and `bash` block | Unchanged |
| B3: `1. 2. 3.` list | `list-style-type: decimal`, numbers visible; `-` list is `disc` |
| B4: mocked 503 with detail | "Something Went Wrong" + the rate-limit text |
| B4: mocked 422 (list detail) | "Something Went Wrong" + "Request failed with status 422." |
| B4: mocked network failure | "Connection Error" + new network text (no "port 8000") |
| B4: mocked 200 with non-JSON body | "Something Went Wrong" + "unexpected response format" |
| B4: old saved error with no `errorKind` | Still "Connection Error" |
| B6: slow reply in chat A, switch to chat B | B: no typing dots, input enabled. A: dots + input locked. Reply added to A only |
| API history | Mock received only `user`/`assistant` messages (error messages filtered) |
| B7: delete chat A while its reply is pending | Chat stays deleted, reply dropped, no stuck loading, no React errors in console |

Not checked: light theme, real mobile devices, the real backend from localhost (blocked by B1).

### Intent-understanding eval for B9 (2026-09-25)
One-off script (kept outside the repo) calling Groq with the same model and settings as the app, paced for the free tier. 22 real requests total. Not an automated test.

| Case | Question (short) | Old prompt | New prompt |
|---|---|---|---|
| screenshot (×3) | "4 places where a working file exists at a production level" | **Refused 3/3** | Answered 3/3: working directory, staging area, local repo, remote repo |
| checkpoint | save a checkpoint to go back to | Answered | Answered |
| same_line | teammate and I edited the same line | Answered | Answered |
| set_aside | put half-finished work aside | Answered | Answered |
| new_feature | try a new idea without breaking the working version | not run | Answered |
| who_changed | see who changed a line and when | not run | Answered |
| err_nff | pasted non-fast-forward push error | not run | Answered, Format A kept |
| cmd_stash | "What does git stash do?" | not run | Answered, Format D kept |
| undo_pushed | undo a pushed commit | not run | Answered, recommends `git revert`; warning block still missing (A2) |
| poem, capital, python, pasta | clearly off-topic | not run | **Refused 4/4** |
| prod_stages | "stages my code goes through before production" (ambiguous) | not run | Git-based answer; assumption not stated (A4) |

All answers had `finish_reason=stop`. Prompt tokens per request: ~2,000 (old) → ~2,750 (new).
Limits: one run per case (temperature 0.4, so answers vary), small set, judged by a refusal-text check plus reading the answers.

## 3. Main testing gaps
1. No backend tests for `ai_service.py` error mapping or rejected CORS origins.
2. The Groq client itself is not mocked, so `ai_service.py` is untested.
3. No frontend tests for session logic (create, select, delete, clear, title) or Markdown rendering.
4. No checks that the AI follows formats A–E, safety warnings, or off-topic refusal.
5. No regression tests for the bugs in [bugs.md](bugs.md).
6. No CI, so nothing runs automatically on push.

## 4. Recommended tests

### 4.1 Backend unit and API tests (pytest + FastAPI TestClient)
Add `pytest` (and `httpx` for TestClient) as dev dependencies. Never call the real Groq API: patch `app.routes.chat.get_gitmate_response` or `app.services.ai_service.Groq`.
- Schema: empty list → 422; empty content → 422; unknown role → 422; after S1 fix, `system` role → 422; after S2 fix, too long / too many → 422; whitespace-only → 422.
- Route: mocked reply → 200 `{response}`; mocked `RuntimeError("x")` → 503 `{detail: "x"}`.
- Service: missing key → `RuntimeError`; placeholder key → `RuntimeError`; each Groq exception type → correct message; empty reply → fallback text; system prompt is always first.
- CORS: allowed origin gets the header; other origins do not; after P0-1, origins come from env.
- `/health` → 200.

### 4.2 Frontend unit/component tests (Vitest + React Testing Library + jsdom)
- `toApiMessages`: drops `error` role and UI fields. (Needs export or move to a util file.)
- `deriveTitle`: newlines collapsed, 48-char cut with `…`.
- `useLocalStorage`: reads default, writes JSON, removes on `null`, survives a throwing `setItem`.
- `ChatPage` with mocked `sendMessageToBackend`: first message creates a session; reply is appended; error adds an error message; new chat; select; delete active chat switches to next; clear history empties storage.
- `ChatMessage`: labeled code block has copy button; **unlabeled block renders as a block (B2)**; **ordered list shows numbers (B3)**; `⚠️` blockquote renders warning style.
- `ChatInput`: Enter sends, Shift+Enter does not, disabled while loading.

### 4.3 AI behavior checks (costs Groq API calls)
Keep a small fixed prompt set (e.g. `backend/evals/prompts.json`) and run manually or with a script. Check by simple rules plus human review:
| Prompt | Expect |
|---|---|
| `! [rejected] main -> main (non-fast-forward)` | Sections "What happened?", "Why?", "Recommended solution" |
| "Create branch login and push it" | Every code block followed by an explanation |
| "What does git stash do?" | "What it does / When to use it / Example / Related commands" |
| "How do I undo my last pushed commit?" | Suggests `git revert`; any `reset --hard` or `push --force` has a `⚠️` warning |
| "Write me a poem about cats" | Fixed off-topic refusal text |
| "What's my latest commit hash?" | Says it cannot see the repo; no invented hash |
| Follow-up: "What is a branch?" then "How do I push it?" | Uses branch context |
Run these after every change to `gitmate_prompt.py`, the model, `max_tokens`, or `temperature`.

### 4.4 Regression tests per bug
Each fix in [implementation_plan.md](implementation_plan.md) should add a test named after its ID (e.g. `test_s1_rejects_system_role`, `ChatMessage.b2.test.jsx`).

### 4.5 Optional end-to-end (Playwright)
Run the Vite app with the backend mocked (route interception) to test: suggestion click → answer shown; copy button; theme toggle persists after reload; chats persist after reload; mobile drawer open/close.

## 5. Smoke-test checklist

### Local (after B1/P0-1 is fixed, or with temporary local edits)
- [ ] `backend/.env` has `GROQ_API_KEY` set (do not print it).
- [ ] `uvicorn app.main:app --reload` starts with no errors.
- [ ] `GET http://localhost:8000/health` → `{"status":"ok",...}`.
- [ ] `http://localhost:8000/docs` loads.
- [ ] `npm run lint` passes. `npm run build` succeeds.
- [ ] `npm run dev` → welcome screen and 6 cards show.
- [ ] Click a suggestion card → user message, typing dots, then an answer.
- [ ] Answer with a code block shows language label and working Copy button.
- [ ] Follow-up question uses previous context.
- [ ] New Chat → welcome screen. Old chat is in the sidebar and opens again.
- [ ] Reload page → chats and theme are kept.
- [ ] Delete one chat; Clear history → sidebar empty.
- [ ] Toggle theme → both themes readable.
- [ ] Stop the backend and send a message → error bubble appears; app does not crash.
- [ ] Narrow window (<768 px) → hamburger opens and closes the sidebar.

### Production (after each deploy)
- [ ] `https://gitmate-ai.onrender.com/health` → 200 (first call may take ~30 s if the service was asleep).
- [ ] `https://git-mate-ai-phi.vercel.app` loads.
- [ ] Send one short question → answer appears (no CORS error in the browser console).
- [ ] Code block copy works.
- [ ] Reload → chat still in the sidebar.
