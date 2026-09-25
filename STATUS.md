# STATUS — GitMate AI

**Last updated:** 2026-09-25 (session 2: model switch deployed; frontend bug fixes on a branch)

## Stage
**Deployed beta / MVP.** The live site works again after PR #1 (the user confirmed production chat works). It is **not production-hardened**: no tests, no abuse protection, and local development is broken.

Live: frontend https://git-mate-ai-phi.vercel.app · backend https://gitmate-ai.onrender.com.

## Branches
| Branch | Contents | State |
|---|---|---|
| `main` | Model switch (B8) + docs + owner's README | Deployed |
| `fix/frontend-confirmed-bugs` | Fixes for B2, B3, B4, B6, B7 + doc updates | Verified in browser (mocked backend); **not pushed or merged yet** |

## AI model
- `openai/gpt-oss-120b` on Groq, `MAX_TOKENS=2048`, `reasoning_effort="low"`, `temperature=0.4`. Deployed.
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
- AI answer quality checked only on a few sample answers (see bugs.md A1, A2).
- No streaming. No request timeout. Cold starts are slow.
- Backend URL, CORS origin, and model name are hardcoded. Vercel preview URLs are blocked by CORS.

## Confirmed bugs (see [bugs.md](bugs.md))
| ID | Severity | Short | State |
|---|---|---|---|
| B8 | Critical | Old model removed from free tier → all chats fail | **Fixed, deployed** |
| B1 | High | Local dev and Vercel previews broken (hardcoded URL + CORS) | Open |
| B2 | Medium | Unlabeled code blocks render as inline code, no copy | Fixed on branch |
| B3 | Medium-Low | Numbered lists show bullets | Fixed on branch |
| B4 | Medium | All errors shown as "Connection Error" | Fixed on branch |
| B5 | Medium | Blocking Groq call in async route | Open |
| B6 | Low | Loading indicator is global | Fixed on branch |
| B7 | Low | Reply lost if chat deleted mid-request | Resolved on branch (by design) |

## Security concerns
S1 client can send `system` role · S2 no input limits · S3 no rate limit/auth (more urgent on the free tier, see X11) · S4 error text leaks setup hint (now visible in the UI after the B4 fix, if the key is ever missing) · S5 public `/docs` (decision) · S6 unneeded `allow_credentials`.

## Testing status
No automated tests, no CI. `oxlint` and `npm run build` pass on the branch. Manual checks: real-API model check (4 requests) and browser checks of the frontend fixes with a mocked backend. See [testing.md](testing.md).

## Tasks
**Completed**
- 2026-09-25 — Codebase inspection and documentation set created. (Documentation only; does not change production readiness.)
- 2026-09-25 — P0-0: model switched to `openai/gpt-oss-120b` (B8). Merged in PR #1, deployed, confirmed working in production.
- 2026-09-25 — P2-5, P2-6, P4-1, P4-2 (B2, B3, B4, B6, B7) on branch `fix/frontend-confirmed-bugs`. Verified in browser. **Not merged.**

**Pending** — everything else in [implementation_plan.md](implementation_plan.md) is `Not started`.

## Current phase
Phase 0 (Development environment), with Phase 2/4 frontend fixes waiting to merge.

## Next recommended task
1. **Push `fix/frontend-confirmed-bugs`, open a PR, merge**, then check a real answer with a numbered list and code block on the live site.
2. Then **P0-1** (config-driven URL and CORS, including Vercel preview URLs — fixes B1 and makes the README's local setup true) and **P0-4** (model name from env var).

## Blockers / unknowns
- Render and Vercel dashboard settings (build/start commands, env vars, Python version, plan tier) are not in the repo and were not checked.
- Why the `VITE_BACKEND_URL` env approach failed on Vercel is unknown.
- Decisions D3, D4, D5, D6, D11 in [PRD.md](PRD.md) are needed for several Phase 1–2 tasks.

## How to update this file
After each session: change "Last updated", move finished tasks to Completed with the date, update bug table and testing status, and set the next task. Only mark something done if it was verified.
