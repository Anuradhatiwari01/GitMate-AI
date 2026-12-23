# STATUS — GitMate AI

**Last updated:** 2026-12-23 (session 3: expired Groq key replaced, S1–S3 fixed in code)

## Stage
**Deployed beta / MVP.** The live site works (the user confirmed after PR #1). It is **not production-hardened**: few automated tests, abuse protection not deployed yet, and local development is broken.

Live: frontend https://git-mate-ai-phi.vercel.app · backend https://gitmate-ai.onrender.com.

## Where the code is
- Everything is on GitHub `main` (latest `a09857b`): model switch (B8), frontend fixes (B2, B3, B4, B6, B7), prompt fix (B9), docs, and a `.gitignore` for `.claude/`.
- The frontend fixes and the B9 prompt fix were committed straight to `main` (no PR). Whether Vercel and Render redeployed them was **not checked**.
- `fix/frontend-confirmed-bugs` points at the same commit as `main` and can be deleted.

## AI model
- `openai/gpt-oss-120b` on Groq, `MAX_TOKENS=2048`, `reasoning_effort="low"`, `temperature=0.4`.
- System prompt is now ~2,750 tokens per request (was ~2,000 before B9).
- **Risk:** the Groq free tier gives 30 requests/min, 8K tokens/min, 1K requests/day for this model, shared by all users — about 2–3 messages per minute site-wide. The model name is hardcoded, and Groq can change free models again.

## Implemented
- `POST /api/chat` with Groq and a Git-only system prompt (intent understanding, formats A–E, safety rules).
- `GET /health`, public `/docs`.
- Chat UI: welcome screen, 6 suggestion cards, Markdown answers (numbered lists, all code blocks with copy), warning callouts, per-chat typing indicator, specific error messages.
- Multiple chats saved in browser localStorage; new / switch / delete / clear.
- Light/dark theme with persistence; responsive sidebar.
Full list: [FEATURES.md](FEATURES.md).

## Known limitations
- Chats exist only in one browser. No accounts.
- AI answer quality checked on ~20 sample answers only (bugs.md A1, A2, A4).
- No streaming. No request timeout. Cold starts are slow.
- Backend URL, CORS origin, and model name are hardcoded. Vercel preview URLs are blocked by CORS.

## Confirmed bugs (see [bugs.md](bugs.md))
| ID | Severity | Short | State |
|---|---|---|---|
| B8 | Critical | Old model removed from free tier → all chats fail | Fixed, deployed |
| B9 | Medium | Plain-language Git questions refused as off-topic | Fixed, on main |
| B1 | High | Local dev and Vercel previews broken (hardcoded URL + CORS) | Open |
| B2 | Medium | Unlabeled code blocks render as inline code, no copy | Fixed, on main |
| B3 | Medium-Low | Numbered lists show bullets | Fixed, on main |
| B4 | Medium | All errors shown as "Connection Error" | Fixed, on main |
| B5 | Medium | Blocking Groq call in async route | Open |
| B6 | Low | Loading indicator is global | Fixed, on main |
| B7 | Low | Reply lost if chat deleted mid-request | Resolved (by design), on main |

AI behavior still open: A1 (format label leaks), A2 (destructive commands without ⚠️ block — seen twice), A4 (ambiguous questions: assumption not stated).

## Security concerns
S1, S2, S3 fixed in code 2026-12-23, **not deployed** · S4 error text leaks setup hint (visible in the UI since the B4 fix, if the key is ever missing) · S5 public `/docs` (decision) · S6 unneeded `allow_credentials`.

## Testing status
10 backend tests pass (`backend/tests/test_chat.py`, Groq mocked, 2026-12-23). No CI. `oxlint` and `npm run build` pass. Manual checks this session: model switch (4 real requests), frontend fixes in the browser with a mocked backend, and a 22-request intent eval for B9. See [testing.md](testing.md).

## Tasks
**Completed (2026-09-25)**
- Codebase inspection and documentation set. (Documentation only; does not change production readiness.)
- P0-0: model switched to `openai/gpt-oss-120b` (B8). PR #1, deployed, confirmed working.
- P2-5, P2-6, P4-1, P4-2: frontend fixes (B2, B3, B4, B6, B7). Verified in browser. On `main`.
- B9: intent-understanding prompt fix. Verified with the eval. On `main`.

**Completed (2026-12-23)**
- Expired `GROQ_API_KEY` replaced on Render and locally by the owner; live chat confirmed working.
- P1-1, P1-2, P1-3 in code (S1–S3), P3-1 started. Not deployed.

**Pending** — everything else in [implementation_plan.md](implementation_plan.md).

## Current phase
Phase 0 (Development environment).

## Next recommended task
1. **Deploy S1–S3**, then check that the rate limit is per visitor (hit it on one network, then try from another).
2. **P0-1** — config-driven URL and CORS, including Vercel preview URLs (fixes B1; makes the README's local setup true).
3. Confirm the limits in D4 and D5, and check the real Groq quota: its page appeared to show 10 requests/min and 100/day for this model on 2026-12-23, lower than the numbers above.
4. Fix A2 in the prompt (require the ⚠️ block even in "Related commands") and A4 (state the assumption for ambiguous questions).

## Blockers / unknowns
- Render and Vercel dashboard settings (auto-deploy, build/start commands, env vars, Python version, plan tier) are not in the repo and were not checked.
- Why the `VITE_BACKEND_URL` env approach failed on Vercel is unknown.
- Decisions D3, D4, D5, D6, D7, D11 in [PRD.md](PRD.md) are needed for several tasks.

## How to update this file
After each session: change "Last updated", move finished tasks to Completed with the date, update bug table and testing status, and set the next task. Only mark something done if it was verified.
