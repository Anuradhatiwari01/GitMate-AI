"""
routes/chat.py
POST /api/chat — the single endpoint the React frontend calls.

Flow:
  1. Validate the incoming JSON body against ChatRequest (Pydantic)
  2. Convert the Pydantic message objects to plain dicts for the AI service
  3. Call get_gitmate_response() to get the LLM reply
  4. Return the reply wrapped in ChatResponse
"""

import logging
from fastapi import APIRouter, HTTPException

from app.schemas.chat import ChatRequest, ChatResponse
from app.services.ai_service import get_gitmate_response

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post(
    "/chat",
    response_model=ChatResponse,
    summary="Send a chat message to GitMate AI",
    description=(
        "Accepts the full conversation history and returns an AI-generated reply "
        "from the llama-3.3-70b-versatile model via Groq, guided by the "
        "GitMate AI system prompt."
    ),
    tags=["Chat"],
)
async def chat(request: ChatRequest) -> ChatResponse:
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

    # Convert Pydantic Message objects → plain dicts expected by the Groq SDK
    messages = [
        {"role": msg.role, "content": msg.content}
        for msg in request.messages
    ]

    logger.info(
        "Chat request received: %d message(s), last role=%s",
        len(messages),
        messages[-1]["role"] if messages else "none",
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
