"""
schemas/chat.py
Pydantic models for the /api/chat endpoint.

Request  → ChatRequest   (list of messages with role + content)
Response → ChatResponse  (single AI response string)
"""

from typing import Annotated, Literal
from pydantic import BaseModel, Field, StringConstraints


class Message(BaseModel):
    """A single turn in the conversation."""

    role: Literal["user", "assistant"] = Field(
        ...,
        description="Who authored this message.",
        examples=["user", "assistant"],
    )
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)] = Field(
        ...,
        description="The text content of the message.",
        examples=["What is git rebase?"],
    )


class ChatRequest(BaseModel):
    """
    The body sent by the React frontend on every user message.
    Includes the full conversation history so the AI has context.
    """

    messages: list[Message] = Field(
        ...,
        min_length=1,
        description="Ordered list of conversation turns (oldest first).",
    )


class ChatResponse(BaseModel):
    """The response returned to the frontend."""

    response: str = Field(
        ...,
        description="The AI-generated reply text.",
    )
