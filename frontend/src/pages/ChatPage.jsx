import { useState, useCallback } from 'react';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import { sendMessageToBackend } from '../services/chatApi';

// ─── Helper ───────────────────────────────────────────────────────────────────

/**
 * Strips internal UI fields (id, timestamp) so the backend only
 * receives the { role, content } pairs it expects.
 */
function toApiMessages(messages) {
  return messages.map(({ role, content }) => ({ role, content }));
}

// ─── ChatPage Component ───────────────────────────────────────────────────────

/**
 * ChatPage — owns all chat state and orchestrates Sidebar + ChatWindow.
 * API calls flow: ChatPage → chatApi.js → FastAPI /api/chat → Groq → response.
 */
export default function ChatPage() {
  const [chats, setChats] = useState([]);        // Sidebar conversation list
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);  // Current conversation messages
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // ── Core send logic ────────────────────────────────────────────────────────
  const sendMessage = useCallback(async (content) => {
    if (!content.trim() || isLoading) return;

    // On the very first message, create a new sidebar entry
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

    // Optimistically add the user message and clear the input immediately
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // ── Real API call ──────────────────────────────────────────────────────
    let aiContent;
    try {
      // Include the new userMsg in the history — we can't read the updated
      // state here yet (React batches state updates), so we construct
      // the array manually from the previous messages + the new one.
      const historyForApi = toApiMessages([...messages, userMsg]);
      aiContent = await sendMessageToBackend(historyForApi);
    } catch (error) {
      // Surface connection/API errors inline as an AI message
      // so the user sees what went wrong without a jarring alert.
      aiContent = [
        '**Something went wrong connecting to GitMate AI.**',
        '',
        `> ${error.message}`,
        '',
        'Make sure the backend server is running:',
        '```bash',
        'cd backend',
        '.venv\\Scripts\\uvicorn app.main:app --reload',
        '```',
      ].join('\n');
    }
    // ──────────────────────────────────────────────────────────────────────

    const aiMsg = {
      id: `msg-ai-${Date.now()}`,
      role: 'assistant',
      content: aiContent,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, aiMsg]);
    setIsLoading(false);
  }, [activeChatId, isLoading, messages]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSend = useCallback(() => {
    sendMessage(input);
  }, [input, sendMessage]);

  const handleSuggestionClick = useCallback((prompt) => {
    sendMessage(prompt);
  }, [sendMessage]);

  const handleNewChat = useCallback(() => {
    setActiveChatId(null);
    setMessages([]);
    setInput('');
  }, []);

  const handleSelectChat = useCallback((chatId) => {
    // Future: load persisted messages for this chatId from storage
    setActiveChatId(chatId);
  }, []);

  const handleDeleteChat = useCallback((chatId) => {
    setChats(prev => prev.filter(c => c.id !== chatId));
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
    }
  }, [activeChatId]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-1 overflow-hidden">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
      />
      <ChatWindow
        messages={messages}
        input={input}
        onInputChange={setInput}
        onSend={handleSend}
        onSuggestionClick={handleSuggestionClick}
        isLoading={isLoading}
      />
    </div>
  );
}
