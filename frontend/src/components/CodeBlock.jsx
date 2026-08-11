import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

/**
 * CodeBlock — renders a syntax-highlighted code snippet with a copy button.
 * Props: code (string), language (string, default 'bash')
 * Always uses a dark background regardless of the app theme (code readability).
 */
export default function CodeBlock({ code, language = 'bash' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback for browsers without clipboard API
      const el = document.createElement('textarea');
      el.value = code;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-gray-700/60 shadow-lg shadow-black/20">
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700/60">
        <div className="flex items-center gap-2">
          {/* Traffic light dots */}
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <span className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
          <span className="ml-2 text-xs font-medium text-gray-400 font-mono tracking-widest uppercase select-none">
            {language || 'code'}
          </span>
        </div>
        <button
          id={`copy-btn-${language}`}
          onClick={handleCopy}
          aria-label="Copy code to clipboard"
          className="
            flex items-center gap-1.5 px-2 py-1 rounded-md
            text-xs text-gray-400 hover:text-gray-200
            hover:bg-gray-700/60
            transition-all duration-150
          "
        >
          {copied ? (
            <>
              <Check size={12} className="text-emerald-400" />
              <span className="text-emerald-400 font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code body */}
      <pre className="
        bg-gray-900 px-5 py-4
        overflow-x-auto text-sm leading-relaxed
        text-gray-200 font-mono
        selection:bg-indigo-500/30
      ">
        <code>{code}</code>
      </pre>
    </div>
  );
}
