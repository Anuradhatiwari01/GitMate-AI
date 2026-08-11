/**
 * services/chatApi.js
 *
 * The single point of contact between the React frontend and the FastAPI backend.
 * All fetch configuration lives here so nothing else in the app needs to know
 * about the API URL or request format.
 */

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';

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
 *   a non-2xx status. The error message is safe to display in the UI.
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
    throw new Error(
      "Can't reach the GitMate backend. Make sure the server is running on port 8000."
    );
  }

  if (!response.ok) {
    // Server responded but with a non-2xx status (e.g. 422 validation, 503 Groq error)
    let detail = `Request failed with status ${response.status}.`;
    try {
      const errorBody = await response.json();
      if (errorBody?.detail) {
        detail = typeof errorBody.detail === 'string'
          ? errorBody.detail
          : JSON.stringify(errorBody.detail);
      }
    } catch {
      // Response body wasn't valid JSON — keep the generic message
    }
    console.error('[chatApi] Server error:', response.status, detail);
    throw new Error(detail);
  }

  const data = await response.json();

  if (!data?.response) {
    throw new Error('The server returned an unexpected response format.');
  }

  return data.response;
}
