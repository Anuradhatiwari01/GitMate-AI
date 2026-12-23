"""
rate_limit.py

Per-visitor rate limit for the public chat endpoint, so one person
cannot use up the shared Groq free-tier quota.
Counts are kept in memory and reset when the server restarts.
"""

from fastapi import Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded

CHAT_RATE_LIMIT = "5/minute;40/day"


def client_ip(request: Request) -> str:
    # Cloudflare (in front of Render) sets this header itself.
    # X-Forwarded-For is not used because clients can fake it.
    return request.headers.get("cf-connecting-ip") or request.client.host


limiter = Limiter(key_func=client_ip)


def rate_limit_handler(request: Request, exc: RateLimitExceeded) -> JSONResponse:
    # The frontend shows `detail` to the user.
    return JSONResponse(
        status_code=429,
        content={"detail": "You've sent too many messages. Please wait a while and try again."},
    )
