"""
main.py
FastAPI application entry point for GitMate AI backend.

Responsibilities:
  - Load environment variables from .env (must happen first)
  - Create and configure the FastAPI app instance
  - Register CORS middleware (allows the Vite frontend on :5173)
  - Mount the API router under /api
  - Expose a health-check endpoint
"""

from dotenv import load_dotenv

# Load .env before anything else reads environment variables
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded

from app.rate_limit import limiter, rate_limit_handler
from app.routes import chat as chat_router

# ── App instance ──────────────────────────────────────────────────────────────

app = FastAPI(
    title="GitMate AI",
    description=(
        "Specialized AI assistant for Git and GitHub concepts. "
        "Helps developers understand Git, debug errors, and generate commands."
    ),
    version="0.1.0",
    docs_url="/docs",       # Swagger UI  → http://localhost:8000/docs
    redoc_url="/redoc",     # ReDoc UI    → http://localhost:8000/redoc
)

# ── Rate limiting ─────────────────────────────────────────────────────────────

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_handler)

# ── CORS ──────────────────────────────────────────────────────────────────────
# Allow the Vite dev server to call the backend during development.
# In production, replace with your actual deployed frontend origin.

ALLOWED_ORIGINS = [
    "https://git-mate-ai-phi.vercel.app"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────

app.include_router(chat_router.router, prefix="/api")

# ── Health check ──────────────────────────────────────────────────────────────

@app.get("/health", tags=["Health"], summary="Health check")
async def health() -> dict:
    """Returns 200 OK when the server is running."""
    return {"status": "ok", "service": "GitMate AI"}


# ── Dev runner ────────────────────────────────────────────────────────────────
# Run directly with: python app/main.py
# Or via uvicorn:    uvicorn app.main:app --reload

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
