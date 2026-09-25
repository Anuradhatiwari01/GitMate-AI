import { useState, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import { sendMessageToBackend } from '../services/chatApi';
import { useLocalStorage, clearAllStorage, STORAGE_KEYS } from '../hooks/useLocalStorage';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Strips UI-only fields and filters role:'error' messages before sending to
 * the backend. Pydantic only accepts role: user | assistant | system.
 */
function toApiMessages(messages) {
  return messages
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(({ role, content }) => ({ role, content }));
}

/**
 * Derives a sidebar title from the first user message.
 * Collapses newlines (e.g., pasted error messages) into a single line.
 */
function deriveTitle(content) {
  const flat = content.replace(/\n+/g, ' ').trim();
  return flat.length > 48 ? flat.slice(0, 48).trimEnd() + '…' : flat;
}

/**
 * Shape of a chat session:
 *   { id: string, title: string, messages: Message[], createdAt: number }
 *
 * Shape of a message:
 *   { id: string, role: 'user'|'assistant'|'error', content: string, timestamp: number,
 *     errorKind?: 'network'|'server' }   // errorKind only on role:'error'
 */

// ─── ChatPage ─────────────────────────────────────────────────────────────────

/**
 * ChatPage — owns ALL chat state and orchestrates Sidebar ↔ ChatWindow.
 *
 * Multi-session model:
 *   `sessions`    — array of chat objects, each with their own messages array.
 *                   Stored under STORAGE_KEYS.SESSIONS ('gitmate_sessions').
 *   `activeChatId`— ID of the currently visible session.
 *                   Stored under STORAGE_KEYS.ACTIVE_ID ('gitmate_active_id').
 *
 * Derived:
 *   `activeMessages` — messages[] of the active session (read-only slice).
 *
 * Props (sidebar open/close owned by App so the header hamburger works):
 *   sidebarOpen    bool
 *   onOpenSidebar  fn
 *   onCloseSidebar fn
 */
export default function ChatPage({ sidebarOpen, onOpenSidebar, onCloseSidebar }) {

  // ── Persisted state ─────────────────────────────────────────────────────
  const [sessions, setSessions]         = useLocalStorage(STORAGE_KEYS.SESSIONS,  []);
  const [activeChatId, setActiveChatId] = useLocalStorage(STORAGE_KEYS.ACTIVE_ID, null);

  // ── Ephemeral state ─────────────────────────────────────────────────────
  const [input, setInput] = useState('');
  // IDs of chats waiting for a reply. Tracked per chat so the typing
  // indicator and input lock only apply to the chat that sent the message.
  const [loadingChatIds, setLoadingChatIds] = useState([]);

  // ── Derived: messages for the active session ────────────────────────────
  const activeMessages = sessions.find(s => s.id === activeChatId)?.messages ?? [];
  const isActiveChatLoading = loadingChatIds.includes(activeChatId);

  // ── Core send logic ─────────────────────────────────────────────────────
  /**
   * sendMessage — the heart of the multi-session model.
   *
   * Steps:
   *  1. If no active chat exists, create one (lazy — only on first message).
   *  2. Optimistically append the user's message to that session.
   *  3. Capture the pre-update history for the API call (no stale-closure risk
   *     because we read from the closure value of `sessions` synchronously).
   *  4. Call the FastAPI backend with the trimmed history.
   *  5. Append the AI (or error) response to the same session.
   */
  const sendMessage = useCallback(async (content) => {
    if (!content.trim() || isActiveChatLoading) return;

    // ── Step 1: Resolve session ──────────────────────────────────────────
    const existingSession = sessions.find(s => s.id === activeChatId);
    let chatId = activeChatId;
    let priorMessages = existingSession?.messages ?? [];

    if (!existingSession) {
      // Lazy creation: chat is born on first message
      chatId = `chat-${Date.now()}`;
    }

    // ── Step 2: Build user message ───────────────────────────────────────
    const userMsg = {
      id:        `msg-user-${Date.now()}`,
      role:      'user',
      content,
      timestamp: Date.now(),
    };

    // ── Step 3: Update sessions state ────────────────────────────────────
    setSessions(prev => {
      if (!existingSession) {
        // New session: prepend it with the first message
        const newSession = {
          id:        chatId,
          title:     deriveTitle(content),
          messages:  [userMsg],
          createdAt: Date.now(),
        };
        return [newSession, ...prev];
      }
      // Existing session: append user message to its messages array
      return prev.map(s =>
        s.id === chatId
          ? { ...s, messages: [...s.messages, userMsg] }
          : s
      );
    });

    if (!existingSession) setActiveChatId(chatId);

    setInput('');
    setLoadingChatIds(prev => [...prev, chatId]);

    // ── Step 4: Call backend ─────────────────────────────────────────────
    // Build history from the messages we captured BEFORE the state update
    // (avoids waiting for React to flush the update).
    const historyForApi = toApiMessages([...priorMessages, userMsg]);

    try {
      const aiContent = await sendMessageToBackend(historyForApi);

      // If the chat was deleted while waiting, no session matches and the
      // reply is dropped on purpose — the user removed that conversation.
      setSessions(prev => prev.map(s =>
        s.id === chatId
          ? {
              ...s,
              messages: [...s.messages, {
                id:        `msg-ai-${Date.now()}`,
                role:      'assistant',
                content:   aiContent,
                timestamp: Date.now(),
              }],
            }
          : s
      ));
    } catch (err) {
      // ── Step 5b: Error response ────────────────────────────────────────
      // chatApi errors carry a display-safe message and a kind
      // ('network' | 'server'). Anything else gets a generic message.
      const errorKind = err?.kind ?? 'server';
      const errorText = err?.kind
        ? err.message
        : 'Something went wrong. Please try again.';

      setSessions(prev => prev.map(s =>
        s.id === chatId
          ? {
              ...s,
              messages: [...s.messages, {
                id:        `msg-error-${Date.now()}`,
                role:      'error',
                content:   errorText,
                errorKind,
                timestamp: Date.now(),
              }],
            }
          : s
      ));
    } finally {
      setLoadingChatIds(prev => prev.filter(id => id !== chatId));
    }
  }, [activeChatId, isActiveChatLoading, sessions, setSessions, setActiveChatId]);

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleSend            = useCallback(() => sendMessage(input),   [input, sendMessage]);
  const handleSuggestionClick = useCallback((p) => sendMessage(p),      [sendMessage]);

  /** Creates a fresh blank slate — the next message will start a new session. */
  const handleNewChat = useCallback(() => {
    setActiveChatId(null);
    setInput('');
  }, [setActiveChatId]);

  /**
   * Switches the active session. ChatWindow immediately shows that session's
   * messages because activeMessages is derived from sessions + activeChatId.
   */
  const handleSelectChat = useCallback((id) => {
    setActiveChatId(id);
    setInput('');
  }, [setActiveChatId]);

  /**
   * Deletes a session. If it was the active one, switches to the next
   * available session (or null if the list is now empty).
   */
  const handleDeleteChat = useCallback((id) => {
    setSessions(prev => prev.filter(s => s.id !== id));

    if (activeChatId === id) {
      const remaining = sessions.filter(s => s.id !== id);
      setActiveChatId(remaining[0]?.id ?? null);
    }
  }, [activeChatId, sessions, setSessions, setActiveChatId]);

  /** Wipes all storage and resets the app to its initial empty state. */
  const handleClearHistory = useCallback(() => {
    clearAllStorage();
    setSessions([]);
    setActiveChatId(null);
    setInput('');
  }, [setSessions, setActiveChatId]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-1 overflow-hidden">
      <Sidebar
        chats={sessions}          /* Sidebar reads .id and .title — no change needed there */
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onClearHistory={handleClearHistory}
        isOpen={sidebarOpen}
        onClose={onCloseSidebar}
      />
      <ChatWindow
        messages={activeMessages}  /* Only the active session's messages */
        input={input}
        onInputChange={setInput}
        onSend={handleSend}
        onSuggestionClick={handleSuggestionClick}
        onOpenSidebar={onOpenSidebar}
        isLoading={isActiveChatLoading}
      />
    </div>
  );
}
