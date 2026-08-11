"""
services/ai_service.py

Handles all communication with the Groq API.
The rest of the application should never import `groq` directly —
always go through this module so the AI provider can be swapped
in one place if needed.
"""

import os
import logging
from groq import Groq, APIConnectionError, APIStatusError, RateLimitError

from app.prompts.gitmate_prompt import SYSTEM_PROMPT

logger = logging.getLogger(__name__)

# ── Model configuration ───────────────────────────────────────────────────────

MODEL = "llama-3.3-70b-versatile"

# Maximum tokens the model will generate per response.
# 1024 covers most Git explanations; raise if responses are cut off.
MAX_TOKENS = 1024

# Controls response creativity. Lower = more focused/deterministic.
# 0.4 gives consistent, accurate technical answers without being robotic.
TEMPERATURE = 0.4


# ── Main function ─────────────────────────────────────────────────────────────

def get_gitmate_response(messages: list[dict]) -> str:
    """
    Sends a conversation history to the Groq API and returns the AI reply.

    Args:
        messages: A list of dicts in OpenAI message format:
                  [{"role": "user"|"assistant"|"system", "content": "..."}]
                  Should NOT include the system prompt — this function prepends it.

    Returns:
        The AI-generated response string.

    Raises:
        RuntimeError: Wraps any Groq API error with a user-friendly message.
    """

    # Validate API key is available
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key or api_key == "your_groq_api_key_here":
        logger.error("GROQ_API_KEY is not set or is still the placeholder value.")
        raise RuntimeError(
            "The Groq API key is not configured. "
            "Please set GROQ_API_KEY in backend/.env"
        )

    # Build the full message list: system prompt first, then conversation history
    full_messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        *messages,
    ]

    try:
        client = Groq(api_key=api_key)

        completion = client.chat.completions.create(
            model=MODEL,
            messages=full_messages,
            max_tokens=MAX_TOKENS,
            temperature=TEMPERATURE,
        )

        reply = completion.choices[0].message.content

        if not reply or not reply.strip():
            logger.warning("Groq returned an empty response.")
            return (
                "I received an empty response from the AI. "
                "Please try rephrasing your question."
            )

        logger.info(
            "Groq response: model=%s tokens_used=%s",
            MODEL,
            completion.usage.total_tokens if completion.usage else "unknown",
        )

        return reply.strip()

    except RateLimitError:
        logger.error("Groq API rate limit exceeded.")
        raise RuntimeError(
            "We've hit the API rate limit. Please wait a moment and try again."
        )

    except APIConnectionError as e:
        logger.error("Could not connect to Groq API: %s", e)
        raise RuntimeError(
            "Could not connect to the AI service. "
            "Please check your internet connection and try again."
        )

    except APIStatusError as e:
        logger.error("Groq API error %s: %s", e.status_code, e.message)
        raise RuntimeError(
            f"The AI service returned an error (HTTP {e.status_code}). "
            "Please try again shortly."
        )

    except Exception as e:
        logger.exception("Unexpected error calling Groq API: %s", e)
        raise RuntimeError(
            "An unexpected error occurred while contacting the AI service. "
            "Please try again."
        )
