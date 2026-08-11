import { useEffect, useRef } from 'react';
import { GitBranch } from 'lucide-react';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import SuggestionCard from './SuggestionCard';

// ─── Suggestions ──────────────────────────────────────────────────────────────

const SUGGESTIONS = [
  {
    icon: '💥',
    category: 'Analyze Error',
    prompt: '! [rejected] main -> main (non-fast-forward)\nerror: failed to push some refs to \'origin\'',
  },
  {
    icon: '🌿',
    category: 'Generate Commands',
    prompt: 'I want to create a new branch called feature/login, make some commits, and push it to GitHub.',
  },
  {
    icon: '🔀',
    category: 'Learn Git',
    prompt: 'What is git rebase and when should I use it instead of merge?',
  },
  {
    icon: '⚠️',
    category: 'Analyze Error',
    prompt: 'error: Your local changes to the following files would be overwritten by merge',
  },
  {
    icon: '↩️',
    category: 'Solve Problem',
    prompt: 'I accidentally committed sensitive credentials to my repo. What should I do?',
  },
  {
    icon: '⚡',
    category: 'Understand',
    prompt: 'What is the difference between git fetch and git pull?',
  },
];

// ─── ChatWindow ───────────────────────────────────────────────────────────────

/**
 * ChatWindow — the main content pane.
 * Shows the welcome screen (empty state) or the live message feed.
 *
 * Props:
 *   messages         [{ id, role, content, timestamp }]
 *   input            string
 *   onInputChange    fn(string)
 *   onSend           fn()
 *   onSuggestionClick fn(string)
 *   onOpenSidebar    fn  — lets the empty state show a menu hint on mobile
 *   isLoading        bool
 */
export default function ChatWindow({
  messages,
  input,
  onInputChange,
  onSend,
  onSuggestionClick,
  isLoading,
}) {
  const messagesEndRef = useRef(null);
  const isEmpty = messages.length === 0;

  // ── Auto-scroll ────────────────────────────────────────────────────────────
  // Fire on both new messages AND when isLoading changes so the typing
  // indicator is always visible as soon as it appears.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <main className="flex-1 h-full flex flex-col overflow-hidden bg-white dark:bg-gray-950 min-w-0">

      {isEmpty ? (
        /* ── Welcome Screen ─────────────────────────────────────── */
        <div className="flex-1 flex flex-col items-center justify-center overflow-y-auto px-4 sm:px-6 py-10">
          <div className="w-full max-w-2xl">

            {/* Hero */}
            <div className="text-center mb-10">
              <div className="
                inline-flex items-center justify-center
                w-16 h-16 rounded-2xl mb-5
                bg-gradient-to-br from-indigo-500 to-purple-600
                shadow-xl shadow-indigo-500/30
              ">
                <GitBranch size={28} className="text-white" />
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mb-3">
                Welcome to GitMate AI
              </h1>
              <p className="text-gray-500 dark:text-gray-400 text-sm sm:text-base leading-relaxed max-w-md mx-auto">
                Your specialized Git &amp; GitHub learning companion.
                Ask anything — from basic concepts to complex workflows.
              </p>

              {/* Feature pills */}
              <div className="flex flex-wrap justify-center gap-2 mt-5">
                {['Understand Git', 'Debug errors', 'Generate commands', 'Learn by doing'].map(tag => (
                  <span
                    key={tag}
                    className="
                      px-3 py-1 rounded-full text-xs font-medium
                      bg-indigo-50 dark:bg-indigo-950/50
                      text-indigo-600 dark:text-indigo-400
                      border border-indigo-100 dark:border-indigo-900/60
                    "
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Suggestion grid */}
            <div>
              <p className="
                text-[11px] font-semibold uppercase tracking-widest
                text-gray-400 dark:text-gray-600
                text-center mb-4 select-none
              ">
                Quick Start
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SUGGESTIONS.map(s => (
                  <SuggestionCard
                    key={s.prompt}
                    icon={s.icon}
                    category={s.category}
                    prompt={s.prompt}
                    onClick={onSuggestionClick}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── Message Feed ──────────────────────────────────────────── */
        <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.map(msg => (
              <ChatMessage key={msg.id} message={msg} />
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className="flex gap-3 items-end">
                {/* Avatar */}
                <div className="
                  flex-shrink-0 w-8 h-8 rounded-full
                  bg-white dark:bg-gray-900
                  border border-gray-200 dark:border-gray-700
                  flex items-center justify-center shadow-sm
                ">
                  <GitBranch size={14} className="text-indigo-500" />
                </div>

                {/* Pulsing bubble */}
                <div className="
                  px-4 py-3.5 rounded-2xl rounded-tl-sm
                  bg-gray-100 dark:bg-gray-800/70
                  border border-gray-200 dark:border-gray-700/60
                ">
                  <div className="flex items-center gap-1" aria-label="GitMate is thinking">
                    {[0, 160, 320].map(delay => (
                      <span
                        key={delay}
                        className="
                          block w-1.5 h-1.5 rounded-full
                          bg-indigo-400 dark:bg-indigo-500
                          animate-bounce
                        "
                        style={{ animationDelay: `${delay}ms`, animationDuration: '1s' }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Scroll anchor */}
            <div ref={messagesEndRef} />
          </div>
        </div>
      )}

      {/* ── Input ──────────────────────────────────────────────────── */}
      <ChatInput
        value={input}
        onChange={onInputChange}
        onSend={onSend}
        isLoading={isLoading}
      />
    </main>
  );
}
