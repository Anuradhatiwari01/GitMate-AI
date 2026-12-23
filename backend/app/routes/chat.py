"""
routes/chat.py
POST /api/chat — the single endpoint the React frontend calls.

Flow:
  1. Validate the incoming JSON body against ChatRequest (Pydantic)
  2. Apply the per-visitor rate limit and the message length limit
  3. Convert the messages to plain dicts and drop old history
  4. Call get_gitmate_response() to get the LLM reply
  5. Return the reply wrapped in ChatResponse
"""

import logging
from fastapi import APIRouter, HTTPException, Request

from app.rate_limit import CHAT_RATE_LIMIT, limiter
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.ai_service import get_gitmate_response

logger = logging.getLogger(__name__)
router = APIRouter()

# ── Input limits ──────────────────────────────────────────────────────────────
# Sized for the Groq free tier (8K tokens/minute, ~2,750 used by the prompt).

MAX_MESSAGE_CHARS = 8_000
MAX_HISTORY_CHARS = 12_000
MAX_HISTORY_MESSAGES = 20


def trim_history(messages: list[dict]) -> list[dict]:
    """Keep the newest messages that fit the limits, so long chats keep working."""
    kept = []
    total = 0
    for message in reversed(messages[-MAX_HISTORY_MESSAGES:]):
        total += len(message["content"])
        if total > MAX_HISTORY_CHARS:
            break
        kept.append(message)
    return kept[::-1]


@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Send a chat message to GitMate AI",
    description=(
        "Accepts the full conversation history and returns an AI-generated reply "
        "from the openai/gpt-oss-120b model via Groq, guided by the "
        "GitMate AI system prompt."
    ),
    tags=["Chat"],
)
@limiter.limit(CHAT_RATE_LIMIT)
async def chat(request: Request, body: ChatRequest) -> ChatResponse:
    """
    POST /api/chat

    Request body:
    {
        "messages": [
            { "role": "user",      "content": "What is git rebase?" },
            { "role": "assistant", "content": "Git rebase is..." },
            { "role": "user",      "content": "And when should I avoid it?" }
        ]
    }

    Response:
    {
        "response": "<AI-generated reply>"
    }
    """

    # Only the newest message is rejected for length. An oversized old message
    # stays in the browser's history and would otherwise block that chat forever.
    if len(body.messages[-1].content) > MAX_MESSAGE_CHARS:
        raise HTTPException(
            status_code=422,
            detail=f"Your message is too long. Please keep it under {MAX_MESSAGE_CHARS:,} characters.",
        )

    # Convert Pydantic Message objects → plain dicts expected by the Groq SDK
    messages = trim_history([msg.model_dump() for msg in body.messages])

    logger.info(
        "Chat request received: %d message(s), last role=%s",
        len(messages),
        messages[-1]["role"],
    )

    try:
        reply = get_gitmate_response(messages)
    except RuntimeError as e:
        # get_gitmate_response raises RuntimeError with a user-friendly message
        # for all known failure modes. Surface it as a 503 so the frontend
        # can display it gracefully.
        logger.error("AI service error: %s", e)
        raise HTTPException(status_code=503, detail=str(e))

    return ChatResponse(response=reply)
