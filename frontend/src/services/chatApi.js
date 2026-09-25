/**
 * services/chatApi.js
 *
 * The single point of contact between the React frontend and the FastAPI backend.
 * All fetch configuration lives here so nothing else in the app needs to know
 * about the API URL or request format.
 */

const BACKEND_URL = 'https://gitmate-ai.onrender.com';

/**
 * Builds an Error the UI can label by type.
 * kind: 'network' (server unreachable) | 'server' (server answered with an error)
 */
function apiError(message, kind) {
  const err = new Error(message);
  err.kind = kind;
  return err;
}

/**
 * Sends the full conversation history to the FastAPI backend and returns
 * the AI's reply as a plain string.
 *
 * @param {Array<{role: string, content: string}>} messageHistory
 *   The complete conversation so far. Each entry must have `role`
 *   ('user' or 'assistant') and `content` (the message text).
 *   The system prompt is added by the backend — do NOT include it here.
 *
 * @returns {Promise<string>} The AI-generated response text.
 *
 * @throws {Error} If the network request fails or the backend returns
 *   a non-2xx status. The error message is safe to display in the UI,
 *   and `error.kind` is 'network' or 'server'.
 */
export async function sendMessageToBackend(messageHistory) {
  let response;

  try {
    response = await fetch(`${BACKEND_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages: messageHistory }),
    });
  } catch (networkError) {
    // fetch() itself threw — the server is unreachable
    console.error('[chatApi] Network error:', networkError);
    throw apiError(
      "Can't reach the GitMate server. Check your internet connection and try again.",
      'network'
    );
  }

  if (!response.ok) {
    // Server responded but with a non-2xx status (e.g. 422 validation, 503 Groq error)
    let detail = `Request failed with status ${response.status}.`;
    try {
      const errorBody = await response.json();
      // 503s carry a user-friendly string. 422 validation details are a
      // list of objects — not readable, so keep the generic message.
      if (typeof errorBody?.detail === 'string') {
        detail = errorBody.detail;
      }
    } catch {
      // Response body wasn't valid JSON — keep the generic message
    }
    console.error('[chatApi] Server error:', response.status, detail);
    throw apiError(detail, 'server');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!data?.response) {
    throw apiError('The server returned an unexpected response format.', 'server');
  }

  return data.response;
}
