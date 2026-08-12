import { useState, useCallback, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import { sendMessageToBackend } from '../services/chatApi';
import { useLocalStorage, clearAllStorage, STORAGE_KEYS } from '../hooks/useLocalStorage';

// ─── Helper ───────────────────────────────────────────────────────────────────

/**
 * Strips UI-only fields and filters out role:'error' messages before
 * sending to the backend (Pydantic only accepts user/assistant/system).
 */
function toApiMessages(messages) {
  return messages
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(({ role, content }) => ({ role, content }));
}

// ─── ChatPage ─────────────────────────────────────────────────────────────────

/**
 * ChatPage — owns all chat state and orchestrates Sidebar + ChatWindow.
 *
 * Persistence strategy:
 *   - messages, chats, and activeChatId are all persisted to localStorage
 *     via the useLocalStorage hook (reads on mount, writes on every change).
 *   - Ephemeral state (input text, isLoading) is intentionally NOT persisted.
 *
 * Props (sidebar open/close is owned by App so the header hamburger works):
 *   sidebarOpen    bool
 *   onOpenSidebar  fn
 *   onCloseSidebar fn
 */
export default function ChatPage({ sidebarOpen, onOpenSidebar, onCloseSidebar }) {

  // ── Persisted state ───────────────────────────────────────────────────────
  const [chats, setChats]               = useLocalStorage(STORAGE_KEYS.CHATS,     []);
  const [activeChatId, setActiveChatId] = useLocalStorage(STORAGE_KEYS.ACTIVE_ID, null);
  const [messages, setMessages]         = useLocalStorage(STORAGE_KEYS.MESSAGES,  []);

  // ── Ephemeral state ───────────────────────────────────────────────────────
  const [input, setInput]       = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // ── Core send logic ────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (content) => {
    if (!content.trim() || isLoading) return;

    // First message in session → create sidebar entry
    let chatId = activeChatId;
    if (!chatId) {
      chatId = `chat-${Date.now()}`;
      const title = content.length > 42
        ? content.slice(0, 42).trimEnd() + '…'
        : content;
      setChats(prev => [{ id: chatId, title }, ...prev]);
      setActiveChatId(chatId);
    }

    const userMsg = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // ── API call ──────────────────────────────────────────────────────────
    try {
      const historyForApi = toApiMessages([...messages, userMsg]);
      const aiContent = await sendMessageToBackend(historyForApi);

      setMessages(prev => [...prev, {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        content: aiContent,
        timestamp: Date.now(),
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: `msg-error-${Date.now()}`,
        role: 'error',
        content: 'Unable to connect to GitMate AI. Please check your connection or try again later.',
        timestamp: Date.now(),
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [activeChatId, isLoading, messages, setChats, setActiveChatId, setMessages]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSend            = useCallback(() => sendMessage(input), [input, sendMessage]);
  const handleSuggestionClick = useCallback((p) => sendMessage(p), [sendMessage]);

  const handleNewChat = useCallback(() => {
    setActiveChatId(null);
    setMessages([]);
    setInput('');
  }, [setActiveChatId, setMessages]);

  const handleSelectChat = useCallback((id) => {
    setActiveChatId(id);
    // Note: full multi-session message loading is a future enhancement.
    // Currently the active session's messages persist across refreshes.
  }, [setActiveChatId]);

  const handleDeleteChat = useCallback((id) => {
    setChats(prev => prev.filter(c => c.id !== id));
    if (activeChatId === id) {
      setActiveChatId(null);
      setMessages([]);
    }
  }, [activeChatId, setChats, setActiveChatId, setMessages]);

  /**
   * Clear History — wipes all localStorage keys and resets all state to
   * their defaults. Called from the Sidebar footer's trash button.
   */
  const handleClearHistory = useCallback(() => {
    clearAllStorage();
    setMessages([]);
    setChats([]);
    setActiveChatId(null);
    setInput('');
  }, [setMessages, setChats, setActiveChatId]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-1 overflow-hidden">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onClearHistory={handleClearHistory}
        isOpen={sidebarOpen}
        onClose={onCloseSidebar}
      />
      <ChatWindow
        messages={messages}
        input={input}
        onInputChange={setInput}
        onSend={handleSend}
        onSuggestionClick={handleSuggestionClick}
        onOpenSidebar={onOpenSidebar}
        isLoading={isLoading}
      />
    </div>
  );
}
