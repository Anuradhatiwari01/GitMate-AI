import { Plus, MessageSquare, GitBranch, Trash2, X } from 'lucide-react';

/**
 * Sidebar — app nav panel with brand, New Chat, and conversation history.
 *
 * Responsive behaviour:
 *   Mobile (< md):  Fixed overlay drawer that slides in from the left.
 *                   A semi-transparent backdrop closes it on tap.
 *   Desktop (≥ md): Always visible, static, part of the flex row.
 *
 * Props:
 *   chats        [{ id, title }]
 *   activeChatId string
 *   onNewChat    fn
 *   onSelectChat fn(id)
 *   onDeleteChat fn(id)
 *   isOpen       bool   — mobile drawer open state
 *   onClose      fn     — closes the mobile drawer
 */
export default function Sidebar({
  chats,
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onClearHistory,
  isOpen,
  onClose,
}) {
  const handleNewChat = () => {
    onNewChat();
    onClose(); // close drawer on mobile after action
  };

  const handleSelectChat = (id) => {
    onSelectChat(id);
    onClose();
  };

  return (
    <>
      {/* ── Mobile backdrop ─────────────────────────────────────────── */}
      {/* Clicking the backdrop closes the drawer */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`
          md:hidden fixed inset-0 z-40
          bg-black/40 backdrop-blur-[2px]
          transition-opacity duration-300
          ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}
        `}
      />

      {/* ── Sidebar panel ───────────────────────────────────────────── */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-50
        w-64 h-full flex-shrink-0 flex flex-col
        bg-gray-50 dark:bg-gray-900
        border-r border-gray-200 dark:border-gray-800
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>

        {/* ── Brand + mobile close ──────────────────────────────────── */}
        <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="
              w-7 h-7 rounded-lg flex-shrink-0
              bg-gradient-to-br from-indigo-500 to-purple-600
              flex items-center justify-center
              shadow-md shadow-indigo-500/30
            ">
              <GitBranch size={14} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-gray-900 dark:text-white leading-none">
                GitMate AI
              </p>
              <p className="text-[10px] text-gray-400 dark:text-gray-600 mt-0.5">
                Git &amp; GitHub Assistant
              </p>
            </div>
          </div>

          {/* Close button — mobile only */}
          <button
            aria-label="Close sidebar"
            onClick={onClose}
            className="
              md:hidden flex items-center justify-center
              w-7 h-7 rounded-lg
              text-gray-400 hover:text-gray-600 dark:hover:text-gray-300
              hover:bg-gray-200 dark:hover:bg-gray-800
              transition-colors duration-150
            "
          >
            <X size={15} />
          </button>
        </div>

        {/* ── New Chat ──────────────────────────────────────────────── */}
        <div className="px-3 pt-3 pb-2">
          <button
            id="new-chat-button"
            onClick={handleNewChat}
            className="
              w-full flex items-center gap-2 px-3 py-2.5 rounded-xl
              text-sm font-medium
              text-gray-600 dark:text-gray-400
              border border-gray-200 dark:border-gray-700
              hover:border-indigo-300 dark:hover:border-indigo-700
              hover:bg-white dark:hover:bg-gray-800
              hover:text-gray-900 dark:hover:text-gray-200
              transition-all duration-200 group
              focus:outline-none focus:ring-2 focus:ring-indigo-500/30
            "
          >
            <Plus
              size={15}
              className="text-indigo-500 group-hover:rotate-90 transition-transform duration-300"
            />
            New Chat
          </button>
        </div>

        {/* ── Chat History ──────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {chats.length > 0 ? (
            <>
              <p className="
                text-[10px] font-semibold uppercase tracking-widest
                text-gray-400 dark:text-gray-600
                px-1 mb-2 mt-1 select-none
              ">
                Recent
              </p>
              <div className="space-y-0.5">
                {chats.map(chat => (
                  <div
                    key={chat.id}
                    onClick={() => handleSelectChat(chat.id)}
                    className={`
                      group flex items-center gap-2 px-3 py-2 rounded-lg
                      cursor-pointer transition-all duration-150
                      ${activeChatId === chat.id
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/40'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200/70 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200 border border-transparent'
                      }
                    `}
                  >
                    <MessageSquare size={13} className="flex-shrink-0 opacity-50" />
                    <span className="text-xs truncate flex-1 leading-snug">{chat.title}</span>
                    <button
                      onClick={e => { e.stopPropagation(); onDeleteChat(chat.id); }}
                      aria-label="Delete chat"
                      className="
                        opacity-0 group-hover:opacity-100
                        p-0.5 rounded
                        text-gray-400 hover:text-red-500
                        transition-all duration-150
                        focus:opacity-100 focus:outline-none
                      "
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center select-none">
              <MessageSquare size={22} className="text-gray-300 dark:text-gray-700 mb-2" />
              <p className="text-xs text-gray-400 dark:text-gray-600">No chats yet</p>
              <p className="text-[10px] text-gray-300 dark:text-gray-700 mt-0.5">
                Start asking a Git question
              </p>
            </div>
          )}
        </div>

        {/* ── Footer ────────────────────────────────────────────────── */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-800 space-y-2">

          {/* Clear history — only shown when there is something to clear */}
          {chats.length > 0 && (
            <button
              id="clear-history-button"
              onClick={onClearHistory}
              title="Clear all chat history"
              className="
                w-full flex items-center justify-center gap-1.5
                py-1.5 px-3 rounded-lg text-[11px] font-medium
                text-gray-400 dark:text-gray-600
                hover:text-red-500 dark:hover:text-red-400
                hover:bg-red-50 dark:hover:bg-red-950/20
                transition-all duration-200
                focus:outline-none focus:ring-1 focus:ring-red-400/30
                group
              "
            >
              <Trash2 size={11} className="transition-transform duration-200 group-hover:scale-110" />
              Clear history
            </button>
          )}

          <p className="text-[10px] text-center text-gray-400 dark:text-gray-600 select-none">
            Powered by{' '}
            <span className="text-indigo-500 font-medium">Groq</span>
            {' '}· GitMate AI
          </p>
        </div>
      </aside>
    </>
  );
}
