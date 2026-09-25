# STATUS — GitMate AI

**Last updated:** 2026-09-25 (session 2: AI model switched locally)

## Stage
**Deployed beta / MVP.** SPEC phases 1–7 were completed according to commit history. It is **not production-hardened**: no tests, no abuse protection, and local development is broken.

> ⚠️ **The live chat is very likely broken right now (B8).** The deployed backend still uses `llama-3.3-70b-versatile`, which returned 404 `model_not_found` on the project's free-tier key. The fix is in the local code but is **not committed or deployed**.

Live: frontend https://git-mate-ai-phi.vercel.app · backend https://gitmate-ai.onrender.com (both returned 200 on 2026-09-25; first backend call took ~32 s). The production chat endpoint was not called.

## AI model
- **Local code:** `openai/gpt-oss-120b` on Groq, `MAX_TOKENS=2048`, `reasoning_effort="low"`, `temperature=0.4`. Verified with 3 real requests (all complete, ~1.4 s).
- **Production:** still `llama-3.3-70b-versatile` until redeploy.
- **Risk:** the Groq free tier gives 30 requests/min, 8K tokens/min, 1K requests/day for this model, shared by all users. Each request uses ~2,000+ tokens. The model name is hardcoded, and Groq can change free models again.

## Implemented
- `POST /api/chat` with Groq and a detailed Git-only system prompt (formats A–E, safety rules).
- `GET /health`, public `/docs`.
- Chat UI: welcome screen, 6 suggestion cards, Markdown answers, highlighted code with copy, warning callouts, typing indicator.
- Multiple chats saved in browser localStorage; new / switch / delete / clear.
- Light/dark theme with persistence; responsive sidebar.
Full list: [FEATURES.md](FEATURES.md).

## Known limitations
- Chats exist only in one browser. No accounts.
- AI answer quality checked only on 3 sample answers (see bugs.md A1, A2).
- No streaming. No request timeout. Cold starts are slow.
- Backend URL, CORS origin, and model name are hardcoded.

## Confirmed bugs (see [bugs.md](bugs.md))
| ID | Severity | Short | State |
|---|---|---|---|
| B8 | Critical | Old model removed from free tier → all chats fail | Fixed locally, not deployed |
| B1 | High | Local dev broken (hardcoded URL + CORS) | Open |
| B2 | Medium | Unlabeled code blocks render as inline code, no copy | Open |
| B3 | Medium-Low | Numbered lists show bullets | Open |
| B4 | Medium | All errors shown as "Connection Error" | Open |
| B5 | Medium | Blocking Groq call in async route | Open |
| B6 | Low | Loading indicator is global | Open |
| B7 | Low | Reply lost if chat deleted mid-request | Open |

## Security concerns
S1 client can send `system` role · S2 no input limits · S3 no rate limit/auth (more urgent now: free-tier limits are small, see X11) · S4 error text leaks setup hint · S5 public `/docs` (decision) · S6 unneeded `allow_credentials`.

## Testing status
No automated tests, no CI. Only `oxlint` exists (passed on 2026-09-25). Manual real-API check of the new model done (3 requests). See [testing.md](testing.md).

## Tasks
**Completed**
- 2026-09-25 — Codebase inspection and documentation set created. (Documentation only; does not change production readiness.)
- 2026-09-25 — P0-0: switched model to `openai/gpt-oss-120b`, raised `MAX_TOKENS` to 2048, set low reasoning effort. Verified locally with real requests. **Not committed or deployed.**

**Pending** — everything else in [implementation_plan.md](implementation_plan.md) is `Not started`.

## Current phase
Phase 0 (Development environment).

## Next recommended task
1. **Deploy the B8 fix:** commit and push the model change, check that Render redeploys, and send one message on the live site.
2. Then **P0-1** (config-driven URL and CORS, fixes B1) and **P0-4** (model name from env var).

## Blockers / unknowns
- Whether Render uses the same Groq key and plan as local is unknown.
- Render and Vercel dashboard settings (build/start commands, env vars, Python version, plan tier) are not in the repo and were not checked.
- Why the `VITE_BACKEND_URL` env approach failed on Vercel is unknown.
- Decisions D3, D4, D5, D6, D11 in [PRD.md](PRD.md) are needed for several Phase 1–2 tasks.

## How to update this file
After each session: change "Last updated", move finished tasks to Completed with the date, update bug table and testing status, and set the next task. Only mark something done if it was verified.
