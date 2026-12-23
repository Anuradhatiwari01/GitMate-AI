# implementation_plan.md — GitMate AI

Prioritized roadmap based on the 2026-09-25 inspection. Done: P0-0 (deployed). Done and on `main`: P2-5, P2-6, P4-1, P4-2, and the B9 prompt fix. Everything else is not started. Bug and security IDs are defined in [bugs.md](bugs.md). Product decisions (D#) are in [PRD.md](PRD.md#11-open-product-decisions).

Priority: **P-High** (do first), **P-Med**, **P-Low**.
Status values: `Not started`, `In progress`, `Done`, `Blocked`. Update status here and in [STATUS.md](STATUS.md).

## Confirmed problems vs recommendations
- **Confirmed problems** (evidence in bugs.md): B1–B8, S1–S6. Tasks that fix them are marked "Fixes: …".
- **Recommendations** (no bug, but improves safety, reliability, or maintainability): tasks with no "Fixes" line, and all of Phase 6.
- Suspected issues (X1–X10) are handled only where the fix is cheap or the risk is high; otherwise verify first.

---

## Phase 0 — Development environment
Goal: anyone can run and change the app locally without touching production config.

### P0-0 — Switch off the removed Llama model
- **Priority:** P-High (Critical) · **Fixes:** B8 · **Depends on:** none
- **Description:** Change `MODEL` to `openai/gpt-oss-120b`, raise `MAX_TOKENS` to 2048, add `reasoning_effort="low"` and `include_reasoning=False`. Update the route description text.
- **Reason:** `llama-3.3-70b-versatile` returns 404 on the free-tier key, so all chats fail.
- **Acceptance:** real request returns a full answer (`finish_reason=stop`) through `/api/chat`; live site answers a message after deploy.
- **Status:** Done — merged in PR #1 and deployed; production chat confirmed working by the user (2026-09-25).

### P0-4 — Model settings from environment variables
- **Priority:** P-Med · **Addresses:** B8 recurrence · **Depends on:** P0-0
- **Description:** Read `GROQ_MODEL` (default `openai/gpt-oss-120b`) and optionally `GROQ_MAX_TOKENS` from env, so a future Groq model change needs only a Render setting, not a code deploy.
- **Acceptance:** changing the env var on Render switches the model after restart; default still works with no env var.
- **Status:** Not started

### P0-1 — Config-driven backend URL and CORS origins
- **Priority:** P-High · **Fixes:** B1 · **Depends on:** none
- **Description:** In `chatApi.js`, use `import.meta.env.VITE_BACKEND_URL` with fallback `http://localhost:8000`. In `main.py`, read allowed origins from an env var (comma-separated), default to the Vercel URL, and include `http://localhost:5173` only when set. Update stale comments. Set `VITE_BACKEND_URL` in Vercel and the origins var in Render (user action).
- **Reason:** Local dev is blocked today; the earlier env approach was dropped because of a Vercel env issue — find the cause (likely the var was not set for the Production environment, or a redeploy was needed after setting it; unverified).
- **Acceptance:** local frontend talks to local backend with no code edits; production still works; preflight from localhost allowed only in dev config.
- **Status:** Not started

### P0-2 — Pin Python dependencies
- **Priority:** P-High · **Depends on:** none
- **Description:** Pin versions in `requirements.txt` (current local: fastapi 0.141.1, uvicorn 0.52.1, pydantic 2.13.4, python-dotenv 1.2.2, groq 1.6.0). Add a Python version file for Render if needed.
- **Reason:** Unpinned deps make production builds unpredictable.
- **Acceptance:** fresh venv install gives the same versions; Render deploy succeeds.
- **Status:** Not started

### P0-3 — Root README and `.env.example`
- **Priority:** P-Med · **Depends on:** P0-1
- **Description:** Add a short root `README.md` (what it is, how to run, links to docs) and `backend/.env.example` / `frontend/.env.example` with variable names only. Replace or remove the Vite template `frontend/README.md`.
- **Acceptance:** a new developer can run the app from the README alone. No secrets in any example file.
- **Status:** Not started

---

## Phase 1 — Security and abuse protection
Goal: the public endpoint cannot be easily misused with the owner's Groq key.

### P1-1 — Reject client `system` messages
- **Priority:** P-High · **Fixes:** S1 · **Depends on:** none (tests: P3-1)
- **Description:** Change `Message.role` to `Literal["user", "assistant"]`.
- **Acceptance:** `system` role → 422; frontend unaffected.
- **Status:** Done in code 2026-12-23 (not deployed)

### P1-2 — Input limits
- **Priority:** P-High · **Fixes:** S2 · **Depends on:** decision D4
- **Description:** Max characters per message, max messages per request, strip whitespace and reject empty.
- **Acceptance:** oversize and whitespace-only requests → 422 with a clear message; normal chats unaffected; frontend shows the reason (needs P2-5).
- **Status:** Done in code 2026-12-23 (not deployed). Old history is trimmed, not rejected.

### P1-3 — Rate limiting
- **Priority:** P-High · **Fixes:** S3 · **Depends on:** D4
- **Description:** Per-IP limit on `/api/chat` (e.g. `slowapi`). Return 429 with a friendly message. Check how Render passes the client IP (proxy headers).
- **Acceptance:** exceeding the limit → 429; frontend shows "too many requests" (P2-5).
- **Status:** Done in code 2026-12-23 (not deployed). Client IP header to be checked on Render.

### P1-4 — Generic client error messages
- **Priority:** P-Med · **Fixes:** S4 · **Depends on:** none
- **Description:** Keep details in server logs; public 503 text should not mention file paths or env var names.
- **Acceptance:** missing-key response does not mention `.env` or `GROQ_API_KEY`.
- **Status:** Not started

### P1-5 — Decide on public API docs
- **Priority:** P-Low · **Fixes:** S5 · **Depends on:** D3
- **Description:** Keep or disable `/docs`/`/redoc` in production via env flag.
- **Acceptance:** behavior matches the decision.
- **Status:** Not started

### P1-6 — Remove `allow_credentials=True`
- **Priority:** P-Low · **Fixes:** S6 · **Depends on:** P0-1
- **Acceptance:** production chat still works; CORS header has no `allow-credentials`.
- **Status:** Not started

---

## Phase 2 — Reliability
### P2-1 — Non-blocking Groq call
- **Priority:** P-High · **Fixes:** B5 · **Depends on:** none
- **Description:** Use `AsyncGroq` and `await`, or change the route to `def`. Reuse one client instead of creating one per request.
- **Acceptance:** `/health` responds while a chat request is waiting (test with a slow mock).
- **Status:** Not started

### P2-2 — Limit history sent to the model
- **Priority:** P-Med · **Addresses:** X1 · **Depends on:** D5
- **Description:** Send only the last N messages (or a token budget). Frontend or backend — decide one place.
- **Acceptance:** a very long chat still gets answers.
- **Status:** Not started

### P2-3 — Handle cut-off answers
- **Priority:** P-Med · **Addresses:** X2 · **Depends on:** D6
- **Description:** Check `finish_reason == "length"` and add a short note, or raise `max_tokens`.
- **Acceptance:** truncated answers are marked; no silent cut-offs.
- **Status:** Not started

### P2-4 — Request timeout and cold-start message
- **Priority:** P-Med · **Addresses:** X3 · **Depends on:** D11
- **Description:** `AbortController` timeout in `chatApi.js`; after ~5 s show "Waking up the server…". Optional: ping `/health` on page load.
- **Acceptance:** users see a clear message during slow starts; a hung request ends with a clear error.
- **Status:** Not started

### P2-5 — Show real error messages
- **Priority:** P-Med · **Fixes:** B4 · **Depends on:** none
- **Description:** Pass `err.message` into the error bubble; choose title/icon by type (network, rate limit, validation, service). Fix the "port 8000" text.
- **Acceptance:** a 503 rate-limit message appears as-is in the UI.
- **Status:** Done, on `main` (verified in browser, 2026-09-25). No automated test yet (P3-2).

### P2-6 — Per-chat loading state
- **Priority:** P-Low · **Fixes:** B6, B7 · **Depends on:** none
- **Description:** Store the loading chat id; show the indicator only in that chat; decide what to do if the chat is deleted mid-request.
- **Acceptance:** switching chats while loading shows no dots in the other chat.
- **Status:** Done, on `main` (verified in browser, 2026-09-25). No automated test yet (P3-2).

---

## Phase 3 — Testing
Can start in parallel with Phase 1. Each fix above should ship with its regression test.

### P3-1 — Backend pytest suite
- **Priority:** P-High · **Depends on:** none
- **Description:** pytest + TestClient with Groq mocked, covering the cases in [testing.md §4.1](testing.md).
- **Acceptance:** `pytest` passes locally; no network calls.
- **Status:** Started 2026-12-23: `/api/chat` route, input and rate-limit tests. Service, CORS origin and `/health` tests missing.

### P3-2 — Frontend Vitest suite
- **Priority:** P-Med · **Depends on:** none
- **Description:** Vitest + RTL + jsdom; cases in [testing.md §4.2](testing.md). Move `toApiMessages`/`deriveTitle` to a util file to test them.
- **Acceptance:** `npm test` passes; B2/B3 tests exist (fail before fix, pass after).
- **Status:** Not started

### P3-3 — AI eval prompt set
- **Priority:** P-Med · **Depends on:** none
- **Description:** Fixed prompts + rule checks from [testing.md §4.3](testing.md). Manual run; uses API credits.
- **Acceptance:** documented results for the current prompt, repeatable after prompt changes.
- **Status:** Partial — a 16-case intent eval was run manually for B9 (results in testing.md). The script lives outside the repo; next step is to add it under `backend/evals/` with the case list.

### P3-4 — CI
- **Priority:** P-Med · **Depends on:** P3-1, P3-2
- **Description:** GitHub Actions: `npm ci`, `npm run lint`, `npm run build`, `npm test`, `pip install`, `pytest`.
- **Acceptance:** CI runs on every push and PR.
- **Status:** Not started

---

## Phase 4 — Rendering and UX fixes
### P4-1 — Unlabeled code blocks
- **Priority:** P-Med · **Fixes:** B2 · **Depends on:** P3-2 recommended
- **Acceptance:** ```` ``` ```` blocks render as a block with copy button and preserved line breaks; inline code unchanged.
- **Status:** Done, on `main` (verified in browser, 2026-09-25). No automated test yet (P3-2).

### P4-2 — Numbered lists
- **Priority:** P-Med · **Fixes:** B3
- **Acceptance:** `1.` lists show numbers; `-` lists show bullets.
- **Status:** Done, on `main` (verified in browser, 2026-09-25). No automated test yet (P3-2).

### P4-3 — Accessibility of sidebar
- **Priority:** P-Low · **Addresses:** X7, X8
- **Description:** Use buttons for chat items; delete visible on focus and on touch.
- **Acceptance:** all sidebar actions work by keyboard; delete reachable on mobile.
- **Status:** Not started

### P4-4 — Confirm destructive UI actions
- **Priority:** P-Low · **Addresses:** X9 · **Depends on:** D9
- **Status:** Not started

### P4-5 — Safe theme storage
- **Priority:** P-Low · **Addresses:** X5
- **Description:** try/catch around `localStorage` in `useTheme.js`.
- **Status:** Not started

---

## Phase 5 — Maintainability
### P5-1 — Remove dead code and unused assets
- **Priority:** P-Low · **Depends on:** none
- **Description:** `CodeBlock.jsx`, `hero.png`, `react.svg`, `vite.svg`, `public/icons.svg`, unused `onOpenSidebar` prop on ChatWindow. Check `favicon.svg` is the intended icon (looks like a template file; unverified).
- **Acceptance:** build and lint pass; no visual change.
- **Status:** Not started

### P5-2 — Reduce bundle size
- **Priority:** P-Low
- **Description:** Use `PrismLight` and register only needed languages (bash, text, json, diff…).
- **Acceptance:** main JS bundle clearly smaller than ~994 KB (measure before/after with `npm run build`).
- **Status:** Not started

### P5-3 — Keep SPEC in sync or mark it historical
- **Priority:** P-Low
- **Description:** Add a note at the top of `SPEC.md` that it is the original spec and that FEATURES.md is current.
- **Status:** Not started

---

## Phase 6 — Optional features (need decisions first)
Recommendations only. Do not start without the user's decision.
| ID | Feature | Decision needed |
|---|---|---|
| P6-1 | Streaming responses | D2 |
| P6-2 | Light-theme code blocks | D8 |
| P6-3 | Export / copy whole chat | — |
| P6-4 | Server-side chat storage / accounts | D1 |
| P6-5 | Relax or tighten off-topic scope | D7 |

---

## Suggested order
P0-1 → P0-4 → P1-1 → P3-1 (with tests for P1-1) → P2-1 → P1-2/P1-3 (after D4) → P0-2 → rest.
