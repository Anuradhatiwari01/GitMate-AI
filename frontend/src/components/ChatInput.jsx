import { useRef, useEffect } from 'react';
import { Send, Loader2 } from 'lucide-react';

/**
 * ChatInput — the message composition area at the bottom of the chat.
 * Props:
 *   value (string)       — controlled input value
 *   onChange (fn)        — called with new string value on each keystroke
 *   onSend (fn)          — called with no args when the user submits
 *   isLoading (bool)     — disables input while the AI is responding
 */
export default function ChatInput({ value, onChange, onSend, isLoading }) {
  const textareaRef = useRef(null);

  // Auto-grow up to ~200px (≈ 6 lines) then scroll — handles long error pastes
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault();
      if (value.trim()) onSend();
    }
  };

  const canSend = value.trim().length > 0 && !isLoading;

  return (
    <div className="flex-shrink-0 px-4 py-3 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
      <div className="max-w-3xl mx-auto">
        {/* Input pill */}
        <div className="
          flex items-end gap-3 px-4 py-3 rounded-2xl
          border border-gray-200 dark:border-gray-700
          bg-gray-50 dark:bg-gray-900
          focus-within:border-indigo-400 dark:focus-within:border-indigo-600
          focus-within:shadow-sm focus-within:shadow-indigo-500/10
          transition-all duration-200
        ">
          <textarea
            ref={textareaRef}
            id="chat-input"
            value={value}
            onChange={e => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask GitMate anything about Git or GitHub..."
            rows={1}
            disabled={isLoading}
            className="
              flex-1 bg-transparent resize-none outline-none
              text-sm text-gray-800 dark:text-gray-200
              placeholder-gray-400 dark:placeholder-gray-600
              leading-relaxed py-0.5 max-h-[200px]
              disabled:opacity-50
              font-sans
            "
          />

          {/* Send button */}
          <button
            id="send-button"
            onClick={onSend}
            disabled={!canSend}
            aria-label="Send message"
            className={`
              flex-shrink-0 w-8 h-8 rounded-xl
              flex items-center justify-center
              transition-all duration-200
              ${canSend
                ? 'bg-indigo-500 hover:bg-indigo-600 text-white shadow-md shadow-indigo-500/25 hover:scale-105 active:scale-95'
                : 'bg-gray-200 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed'
              }
            `}
          >
            {isLoading
              ? <Loader2 size={14} className="animate-spin" />
              : <Send size={14} />
            }
          </button>
        </div>

        {/* Hint */}
        <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-2 select-none">
          <kbd className="px-1.5 py-0.5 text-[10px] rounded border border-gray-200 dark:border-gray-700 font-mono">Enter</kbd>
          {' '}to send ·{' '}
          <kbd className="px-1.5 py-0.5 text-[10px] rounded border border-gray-200 dark:border-gray-700 font-mono">Shift+Enter</kbd>
          {' '}for new line
        </p>
      </div>
    </div>
  );
}
