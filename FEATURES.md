# FEATURES — GitMate AI

Inventory of features as they exist in the code. Last verified: 2026-09-25.

Status labels:
- **Implemented** — present in code and works as designed (by code reading or a check in this session).
- **Partial** — present but with a known gap.
- **Planned** — described in SPEC or the roadmap, not in code.
- **Unverified** — present in code, but whether it works well has not been checked (usually AI answer quality).

Bug IDs point to [bugs.md](bugs.md). Task IDs point to [implementation_plan.md](implementation_plan.md).

## Backend
| Feature | Status | Files | Notes / limitations |
|---|---|---|---|
| `POST /api/chat` | Implemented | `backend/app/routes/chat.py`, `schemas/chat.py` | Accepts full history. 422 for empty or whitespace-only content, `system` role, or a newest message over 8,000 characters. |
| Groq call with system prompt | Implemented | `backend/app/services/ai_service.py` | Model `openai/gpt-oss-120b`, `max_tokens=2048`, `reasoning_effort="low"`, `include_reasoning=False`, `temperature=0.4` (changed 2026-09-25 for B8; deployed). New client per request. Blocking call inside async route (B5). History is trimmed in `chat.py` (20 messages / 12,000 characters). |
| Error mapping | Implemented | `ai_service.py`, `chat.py` | Rate limit, connection, HTTP status, unknown → `RuntimeError` → HTTP 503 with a message. Missing key message mentions `backend/.env` (S4). |
| Empty AI reply fallback | Implemented | `ai_service.py:85-90` | Returns a fixed "empty response" text with HTTP 200. |
| `GET /health` | Implemented | `backend/app/main.py:58-61` | Verified 200 locally and in production. |
| Swagger `/docs`, ReDoc `/redoc` | Implemented | `main.py:32-33` | Public in production (S5). |
| CORS | Partial | `main.py:40-50` | Only `https://git-mate-ai-phi.vercel.app`. Localhost rejected (B1). |
| Rate limiting | Implemented (not deployed) | `backend/app/rate_limit.py` | 5/minute and 40/day per IP, in memory. No auth. |

## AI behavior (system prompt)
All of these are instructions in `backend/app/prompts/gitmate_prompt.py`. Nothing in code enforces or tests them.
| Feature | Status | Notes |
|---|---|---|
| Format A — Git error analyzer | Unverified | "What happened? / Why? / Recommended solution / Warning" |
| Format B — Command generator | Unverified | Each command followed by a one-line explanation |
| Format C — Concept explainer | Unverified | Definition, analogy, example |
| Format D — Command explainer | Unverified | What it does / When / Example / Related |
| Format E — Problem solver | Unverified | One clarifying question if ambiguous, safest fix |
| Destructive-command safety rules | Unverified | Warning block, safer alternatives, force-push rules |
| Intent understanding (plain-language questions) | Implemented | Maps everyday phrasing to Git concepts and names the Git terms. Added for B9; checked with a 16-request eval |
| Off-topic refusal | Implemented | Fixed refusal sentence, only when there is no Git meaning. 4/4 clearly off-topic questions refused in the eval |
| Honesty rules | Unverified | No fake execution, no fake hashes, state uncertainty |
| Conversation context | Implemented | Full history sent each request. No limit, so very long chats may fail (suspected, see bugs.md). |

## Frontend
| Feature | Status | Files | Notes / limitations |
|---|---|---|---|
| Header with logo, "Beta" badge, theme toggle | Implemented | `src/App.jsx` | SPEC's `Navbar.jsx` does not exist; header is inline in `App.jsx`. |
| Welcome screen + 6 suggestion cards | Implemented | `components/ChatWindow.jsx:9-40`, `SuggestionCard.jsx` | Clicking a card sends the prompt immediately. |
| Chat input (Enter to send, Shift+Enter newline, auto-grow to 200px) | Implemented | `components/ChatInput.jsx` | Disabled while loading. |
| Message bubbles with timestamps | Implemented | `components/ChatMessage.jsx` | User text is plain; assistant text is Markdown. |
| Markdown rendering (GFM tables, headings, links in new tab) | Implemented | `ChatMessage.jsx:94-274` | Numbered lists showed bullets (B3) — fixed. |
| Syntax-highlighted code blocks with language label + copy | Implemented | `ChatMessage.jsx:10-76, 244-273` | Plain ``` blocks rendered as inline code (B2) — fixed; they now show as `text` blocks with Copy. Always dark theme. |
| Warning callouts | Implemented | `ChatMessage.jsx:80-90, 144-169` | Blockquote containing `⚠️` or `warning:` becomes an amber box. |
| Typing indicator + auto-scroll | Implemented | `ChatWindow.jsx:71-73, 152-185` | Indicator was global (B6) — fixed; now per chat via `loadingChatIds` in `ChatPage.jsx`. |
| Error bubble | Implemented | `ChatPage.jsx:153-179`, `ChatMessage.jsx:276-310`, `services/chatApi.js` | Was always "Connection Error" (B4) — fixed. Now shows the real message; title "Connection Error" or "Something Went Wrong" by `errorKind`. Error messages are stored but not sent to the API. |
| Multiple chat sessions | Implemented | `pages/ChatPage.jsx` | Chat is created on first message. Title = first message, max 48 chars. |
| Chat persistence in localStorage | Implemented | `hooks/useLocalStorage.js` | Keys `gitmate_sessions`, `gitmate_active_id`. Browser-only, no size limit, write errors only logged. |
| Delete chat / clear all history | Implemented | `components/Sidebar.jsx`, `ChatPage.jsx:191-206` | No confirmation. Delete icon shows on hover only (touch visibility unverified). |
| Light/dark theme with persistence | Implemented | `hooks/useTheme.js`, `ThemeToggle.jsx` | Key `gitmate-theme`. Falls back to OS setting. |
| Responsive sidebar (drawer on mobile) | Implemented | `Sidebar.jsx`, `App.jsx` | Not tested on real devices in this session. |
| `CodeBlock.jsx` component | Unused | `components/CodeBlock.jsx` | Not imported anywhere. Dead code. |

## From SPEC but not built
| SPEC item | Status |
|---|---|
| `Navbar.jsx` component (SPEC §23) | Not built (header inline in `App.jsx`) |
| Code blocks compatible with light theme (SPEC §17) | Planned (P6-2) |
| Clear error states for each failure type (SPEC §12) | Implemented (B4 fixed) |
| "Continue previous conversations during the session" (SPEC §12) | Implemented and goes further: chats persist across browser restarts |
