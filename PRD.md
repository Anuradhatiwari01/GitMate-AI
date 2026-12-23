# PRD — GitMate AI

Product requirements based on [SPEC.md](SPEC.md) (original intent) and the current code (actual behavior). Last updated: 2026-09-25.

Status labels used below:
- **Existing** — implemented and seen in code.
- **Partial** — implemented but with a known gap (see [bugs.md](bugs.md)).
- **Planned** — in SPEC or roadmap, not built.

## 1. What GitMate AI is
A web chat assistant that specializes in Git and GitHub. It explains, diagnoses, and generates Git commands with an explanation for every command. It is meant to teach, not just give answers.

## 2. Problem
Beginner and intermediate developers often:
- do not understand Git error messages,
- copy commands they do not understand,
- run destructive commands (`reset --hard`, `push --force`) without knowing the risk,
- confuse Git and GitHub concepts.

General chatbots can answer, but they do not focus on Git, do not follow a stable answer structure, and do not always warn about data loss.

## 3. Target users
- Primary: beginner developers and students learning Git.
- Secondary: intermediate developers who hit an unfamiliar error or workflow.
- Not targeted: teams needing repository automation, or Git hosting admins.

## 4. Goals
1. Explain Git/GitHub concepts in simple language.
2. Turn a pasted Git error into: what happened, why, and a safe fix.
3. Turn a plain-language situation into commands, each explained.
4. Prefer safe commands and warn clearly about data loss.
5. Feel like a focused developer tool (clean UI, code blocks, copy buttons, dark mode).

Success metrics: **not defined yet** (open decision D10).

## 5. Core user workflows
| # | Workflow | Status |
|---|---|---|
| W1 | Open app → see welcome screen with 6 suggestion cards → click one → it is sent as a question | Existing |
| W2 | Type a concept question ("What is rebase?") → get a structured explanation | Existing |
| W3 | Paste a Git error → get "What happened / Why / Recommended solution / Warning" | Existing (prompt-driven; quality unverified) |
| W4 | Describe a situation → get commands, each followed by an explanation | Existing (prompt-driven; quality unverified) |
| W5 | Ask a follow-up ("how do I push it?") → the answer uses earlier context | Existing (full history sent each time) |
| W6 | Copy a command or code block | Existing — all code blocks get a copy button (B2 fixed) |
| W7 | Start a new chat, switch between chats, delete a chat, clear all history | Existing (browser-only storage) |
| W8 | Switch light/dark theme; choice is remembered | Existing |
| W9 | See loading state and error state | Existing — real error message and type shown (B4 fixed) |

## 6. Functional requirements
| ID | Requirement | Status |
|---|---|---|
| FR1 | Backend exposes `POST /api/chat` taking the full message history and returning `{ "response": string }` | Existing |
| FR2 | Backend adds the GitMate system prompt; frontend never sends it | Existing (client `system` messages rejected — S1) |
| FR3 | Answer formats: A error analyzer, B command generator, C concept explainer, D command explainer, E problem solver | Existing (prompt only; not enforced or tested) |
| FR4 | Destructive commands must come with a warning and a safer alternative when one exists | Existing (prompt only; not enforced or tested) |
| FR5 | Off-topic questions get a fixed refusal message | Existing (prompt only) |
| FR5a | Questions asked in plain, non-Git words are understood and mapped to Git concepts, with the Git terms named in the answer | Existing (prompt only; fixed in B9) |
| FR6 | Markdown rendering: headings, lists, tables, inline code, fenced code with language label and copy, warning callouts | Existing (B2, B3 fixed) |
| FR7 | Multiple chat sessions with titles from the first message, stored in the browser | Existing |
| FR8 | Theme toggle with persistence and OS default | Existing |
| FR9 | Responsive layout with mobile sidebar drawer | Existing (mobile delete button visibility unverified) |
| FR10 | Health check endpoint | Existing (`GET /health`) |
| FR11 | Clear, specific error messages to the user (rate limit, service down, bad input) | Existing (B4 fixed) |
| FR12 | Code blocks that match light and dark theme (SPEC §17) | Planned — code blocks are always dark |
| FR13 | Streaming responses | Planned / undecided (D2) |

## 7. Non-functional requirements
| ID | Requirement | Status |
|---|---|---|
| NFR1 | Groq API key stays on the backend only | Existing (verified: frontend has no key) |
| NFR2 | Public endpoint must resist abuse (input size limits, rate limits) | Implemented in code, not deployed (S2, S3) |
| NFR3 | Backend must stay responsive while waiting on Groq | Not met (B5) |
| NFR4 | Reasonable first-response time; cold start handled with a clear message | Not met (~32 s cold start observed on `/health`; no timeout or hint) |
| NFR5 | Local development works with config, not code edits | Not met (B1) |
| NFR6 | Automated tests for backend, frontend, and AI behavior | Missing (see [testing.md](testing.md)) |
| NFR7 | Reproducible builds (pinned Python deps) | Not met |
| NFR8 | Accessibility: keyboard use for all controls | Partial (sidebar items are clickable `div`s) |

## 8. Safety requirements
- The assistant must not claim it ran a command, saw the user's terminal, or inspected a repository.
- It must not invent commit hashes, branch names, or error text.
- It must state uncertainty ("This is likely…") instead of guessing as fact.
- It must prefer `git revert`, `reset --soft`, `stash`, and `push --force-with-lease` over destructive options, and warn when a destructive command is shown.
- All of the above are currently enforced **only by the system prompt**. There is no automated check.

## 9. What GitMate AI is NOT
- It does **not** run Git commands or access the user's machine or repository.
- It does **not** connect to GitHub accounts or read repositories.
- It has **no user accounts** and **no server-side chat storage**. Chats live only in the user's browser `localStorage`.
- It is **not** a general-purpose chatbot. Non-Git questions are refused (by prompt).
- It is **not** a guarantee of correct commands. Answers are LLM output and can be wrong.

## 10. Planned capabilities (not built)
Only items that come from SPEC or from the roadmap. None are started.
- Specific error messages in the UI (P2-5).
- Theme-aware code blocks (P6-2).
- Streaming answers (P6-1, needs decision D2).
- Any items in Phase 6 of [implementation_plan.md](implementation_plan.md) need a product decision first.

## 11. Open product decisions
Recorded, not decided. Do not guess these in code.
| ID | Question |
|---|---|
| D1 | Should chats stay browser-only, or do we want accounts and server storage later? |
| D2 | Should answers stream token by token? |
| D3 | Should `/docs` and `/redoc` be public in production? |
| D4 | What rate limit and input size limits are acceptable? Defaults in code, awaiting owner confirmation: 5/minute and 40/day per IP, 8,000 characters per message |
| D5 | How much chat history should be sent to the model? Default in code, awaiting owner confirmation: newest 20 messages, 12,000 characters |
| D6 | Which Groq model and `max_tokens` value? Now `openai/gpt-oss-120b` at 2048 (forced by B8). Stay on the free tier, or pay for higher limits? |
| D7 | Should off-topic refusal stay strict, or allow nearby topics (e.g. shell basics, CI, SSH keys)? |
| D8 | Should code blocks follow the light theme? |
| D9 | Should delete chat / clear history ask for confirmation? |
| D10 | What are the success metrics (usage, answer quality, error-fix rate)? |
| D11 | Hosting plan: is the Render cold start acceptable, or should the backend stay warm? |
