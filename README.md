# GitMate AI

A full-stack AI assistant for Git and GitHub. Paste a Git error, describe what you want to do, or ask about a concept, and get a clear explanation with commands you can copy. It is instructed to warn you before commands that can destroy work, such as `git push --force`.

[![Live demo](https://img.shields.io/badge/demo-live-brightgreen)](https://git-mate-ai-phi.vercel.app)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)

**[Try it live](https://git-mate-ai-phi.vercel.app)** · [API docs](https://gitmate-ai.onrender.com/docs)

> The first reply can take 30 seconds or more while the backend wakes up.

![GitMate AI welcome screen](docs/screenshot.png)

## Features

| Feature | What it does |
|---|---|
| Error analysis | Explains a pasted Git error: what happened, why, and how to fix it |
| Command generation | Turns a plain-language goal into Git commands, each with an explanation |
| Concept help | Explains Git ideas with a definition, an analogy and an example |
| Safety guidance | Prompted to flag destructive commands and suggest safer options |
| Saved chats | Keeps multiple conversations in the browser, with no account needed |
| Readable answers | Markdown, syntax highlighting, copy buttons and warning boxes |
| Responsive UI | Light and dark themes, with a drawer sidebar on mobile |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, react-markdown |
| Backend | Python, FastAPI, Pydantic v2, Uvicorn |
| AI | Groq API, `openai/gpt-oss-120b` |
| Rate limiting | slowapi |
| Testing and linting | pytest, oxlint |
| Hosting | Vercel (frontend), Render (backend) |

## Architecture

```mermaid
flowchart LR
    U([User]) --> FE["React app<br/>Vercel"]
    FE <--> LS[("localStorage<br/>chats and theme")]
    FE -->|"POST /api/chat"| BE

    subgraph BE["FastAPI backend, Render"]
        direction TB
        V["Validate input"] --> R["Rate limit by IP"]
        R --> T["Trim old history"]
        T --> P["Add system prompt"]
    end

    BE --> G["Groq API<br/>gpt-oss-120b"]
```

### Design decisions

- **The API key stays on the server.** The browser only talks to the backend.
- **The backend stores no chats.** History lives in the browser, and each request sends the conversation for context.
- **One module calls Groq.** Changing the AI provider means changing one file, `ai_service.py`.
- **Long chats keep working.** Older messages are trimmed to fit the model's token limit instead of causing an error.
- **The rate limit ignores `X-Forwarded-For`.** Clients can fake that header, so the limit uses the IP address set by Cloudflare.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/chat` | Send a conversation and get a reply |
| `GET` | `/health` | Check that the server is running |
| `GET` | `/docs` | Interactive API docs |

```json
// Request
{ "messages": [{ "role": "user", "content": "What is git rebase?" }] }

// Response
{ "response": "**Git rebase** moves your commits..." }
```

| Protection | Limit | Response |
|---|---|---|
| Allowed roles | `user` and `assistant` only | `422` |
| New message length | 8,000 characters | `422` |
| Requests per IP | 5 per minute, 40 per day | `429` |
| History sent to the model | Newest 20 messages, up to 12,000 characters | Older messages are dropped |

If the AI service fails, the API returns `503` with a readable message.

## Project structure

```text
backend/
├── app/
│   ├── main.py             App setup, CORS, health check
│   ├── rate_limit.py       Per-IP rate limit
│   ├── routes/chat.py      POST /api/chat
│   ├── schemas/chat.py     Request and response models
│   ├── services/           Groq API calls and error handling
│   └── prompts/            System prompt
└── tests/                  API tests
frontend/
└── src/
    ├── pages/              Chat state and send logic
    ├── components/         Chat window, messages, input, sidebar
    ├── hooks/              Saved chats and theme
    └── services/           Backend API calls
```

## Run locally

You need Node.js 20.19+ or 22.12+, Python 3.11+, and a free [Groq API key](https://console.groq.com/keys).

**1. Clone the project**

```bash
git clone https://github.com/Anuradhatiwari01/GitMate-AI.git
cd GitMate-AI
```

**2. Point the app at your machine**

The code currently uses the live URLs, so change these two values. Don't commit them.

| File | Change |
|---|---|
| `frontend/src/services/chatApi.js` | Set `BACKEND_URL` to `'http://localhost:8000'` |
| `backend/app/main.py` | Add `"http://localhost:5173"` to `ALLOWED_ORIGINS` |

**3. Start the backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
```

```bash
uvicorn app.main:app --reload
```

**4. Start the frontend** in a second terminal

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## Tests

The backend tests cover validation, input limits, history trimming, rate limiting and error responses. The AI call is mocked, so they need no API key.

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest
```

## Roadmap

- [ ] Set the backend URL and CORS origins through environment variables
- [ ] Run tests automatically with GitHub Actions
- [ ] Add frontend tests
- [ ] Make the Groq call non-blocking

More detail: [Architecture](ARCHITECTURE.md) · [Features](FEATURES.md) · [Known issues](bugs.md) · [Full plan](implementation_plan.md)

## Author

**Anuradha Tiwari**, B.Tech Computer Science student at Sitare University · [GitHub](https://github.com/Anuradhatiwari01)
