import { GitBranch, User, AlertTriangle, WifiOff } from 'lucide-react';
import CodeBlock from './CodeBlock';

// ─── Markdown-lite parser ────────────────────────────────────────────────────

function parseSegments(content) {
  const segments = [];
  const codeBlockRe = /```(\w*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRe.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', content: content.slice(lastIndex, match.index) });
    }
    segments.push({
      type: 'code',
      language: match[1] || 'bash',
      content: match[2].trim(),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    segments.push({ type: 'text', content: content.slice(lastIndex) });
  }

  return segments;
}

function renderInline(text, keyPrefix) {
  const parts = text.split(/(\*\*(?:[^*]|\*(?!\*))+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    const key = `${keyPrefix}-inline-${i}`;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-gray-900 dark:text-gray-100">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="
            px-1.5 py-0.5 rounded
            bg-gray-200 dark:bg-gray-700
            text-indigo-600 dark:text-indigo-300
            text-[0.8em] font-mono leading-none
          "
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

function classifyLine(line) {
  if (!line.trim())                                          return { type: 'blank' };
  if (line.match(/^-{3,}$/) || line.match(/^\*{3,}$/))      return { type: 'hr' };
  if (line.startsWith('# '))                                 return { type: 'h1', content: line.slice(2) };
  if (line.startsWith('## '))                                return { type: 'h2', content: line.slice(3) };
  if (line.startsWith('### '))                               return { type: 'h3', content: line.slice(4) };
  if (/^\*\*[^*]+\*\*[:\s]*$/.test(line.trim()))            return { type: 'bold-heading', content: line.trim() };
  if (line.startsWith('> '))                                 return { type: 'blockquote', content: line.slice(2) };
  if (line.match(/^[-*] /))                                  return { type: 'bullet', content: line.slice(2) };
  if (line.match(/^\d+\. /))                                 return {
    type: 'numbered',
    num: line.match(/^(\d+)\./)[1],
    content: line.replace(/^\d+\. /, ''),
  };
  return { type: 'paragraph', content: line };
}

function isWarningLine(text) {
  return text.includes('⚠️') || /warning:/i.test(text);
}

function renderTextBlock(text, blockKey) {
  const lines = text.split('\n');
  const elements = [];

  lines.forEach((line, i) => {
    const key = `${blockKey}-line-${i}`;
    const classified = classifyLine(line);

    switch (classified.type) {

      case 'blank':
        elements.push(<div key={key} className="h-2" />);
        break;

      case 'hr':
        elements.push(<hr key={key} className="my-3 border-gray-200 dark:border-gray-700" />);
        break;

      case 'h1':
        elements.push(
          <h2 key={key} className="text-base font-bold mt-4 mb-1.5 text-gray-900 dark:text-gray-100">
            {renderInline(classified.content, key)}
          </h2>
        );
        break;

      case 'h2':
        elements.push(
          <h3 key={key} className="text-sm font-bold mt-3 mb-1 text-gray-900 dark:text-gray-100 uppercase tracking-wide">
            {renderInline(classified.content, key)}
          </h3>
        );
        break;

      case 'h3':
        elements.push(
          <h4 key={key} className="text-sm font-semibold mt-2.5 mb-0.5 text-gray-800 dark:text-gray-200">
            {renderInline(classified.content, key)}
          </h4>
        );
        break;

      case 'bold-heading':
        elements.push(
          <p key={key} className="text-sm font-bold mt-3 mb-0.5 text-gray-900 dark:text-gray-100">
            {renderInline(classified.content, key)}
          </p>
        );
        break;

      case 'blockquote': {
        const warn = isWarningLine(classified.content);
        elements.push(
          <div
            key={key}
            className={`
              flex items-start gap-2.5 my-2 px-3 py-2 rounded-lg
              ${warn
                ? 'bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 border-l-4 border-l-amber-400'
                : 'bg-gray-50 dark:bg-gray-900/50 border-l-2 border-indigo-400 pl-3'
              }
            `}
          >
            {warn && <AlertTriangle size={14} className="flex-shrink-0 mt-0.5 text-amber-500" />}
            <span className={`text-sm leading-relaxed ${warn ? 'text-amber-800 dark:text-amber-300' : 'text-gray-600 dark:text-gray-400 italic'}`}>
              {renderInline(classified.content, key)}
            </span>
          </div>
        );
        break;
      }

      case 'bullet':
        elements.push(
          <div key={key} className="flex gap-2.5 my-0.5 text-sm">
            <span className="text-indigo-400 flex-shrink-0 mt-0.5 select-none leading-5">•</span>
            <span className="leading-relaxed text-gray-800 dark:text-gray-200">
              {renderInline(classified.content, key)}
            </span>
          </div>
        );
        break;

      case 'numbered':
        elements.push(
          <div key={key} className="flex gap-2.5 my-0.5 text-sm">
            <span className="text-indigo-400 flex-shrink-0 font-mono text-xs mt-0.5 w-4 text-right select-none leading-5">
              {classified.num}.
            </span>
            <span className="leading-relaxed text-gray-800 dark:text-gray-200">
              {renderInline(classified.content, key)}
            </span>
          </div>
        );
        break;

      default:
        elements.push(
          <p key={key} className="text-sm leading-relaxed my-0.5 text-gray-800 dark:text-gray-200">
            {renderInline(classified.content, key)}
          </p>
        );
    }
  });

  return elements;
}

// ─── Error bubble ─────────────────────────────────────────────────────────────

function ErrorBubble({ message }) {
  return (
    <div className="flex justify-center">
      <div className="
        flex items-start gap-3
        px-4 py-3 rounded-2xl
        max-w-[90%] sm:max-w-[80%]
        bg-red-50 dark:bg-red-950/30
        border border-red-200 dark:border-red-800/50
        shadow-sm
      ">
        <div className="flex-shrink-0 mt-0.5">
          <WifiOff size={14} className="text-red-500" />
        </div>
        <div>
          <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-0.5 uppercase tracking-wide">
            Connection Error
          </p>
          <p className="text-sm text-red-700 dark:text-red-300 leading-relaxed">
            {message.content}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * ChatMessage — renders a single message bubble.
 * Handles role: 'user', 'assistant', or 'error'.
 */
export default function ChatMessage({ message }) {
  // ── Error bubble ──────────────────────────────────────────────────────────
  if (message.role === 'error') {
    return <ErrorBubble message={message} />;
  }

  const isUser   = message.role === 'user';
  const segments = isUser ? null : parseSegments(message.content);

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>

      {/* Avatar */}
      <div className={`
        flex-shrink-0 w-8 h-8 rounded-full
        flex items-center justify-center
        ${isUser
          ? 'bg-indigo-500 shadow-md shadow-indigo-500/30'
          : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-sm'
        }
      `}>
        {isUser
          ? <User size={14} className="text-white" />
          : <GitBranch size={14} className="text-indigo-500" />
        }
      </div>

      {/* Bubble */}
      <div className={`flex flex-col gap-1 max-w-[82%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`
          px-4 py-3 rounded-2xl text-sm
          ${isUser
            ? 'bg-indigo-500 text-white rounded-tr-sm shadow-md shadow-indigo-500/20'
            : 'bg-gray-100 dark:bg-gray-800/70 text-gray-800 dark:text-gray-200 rounded-tl-sm border border-gray-200 dark:border-gray-700/60'
          }
        `}>
          {isUser ? (
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          ) : (
            <div className="space-y-0.5">
              {segments.map((seg, i) =>
                seg.type === 'code' ? (
                  <CodeBlock key={i} code={seg.content} language={seg.language} />
                ) : (
                  <div key={i}>
                    {renderTextBlock(seg.content, `${message.id}-seg-${i}`)}
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Timestamp */}
        <span className="text-[11px] text-gray-400 dark:text-gray-600 px-1 select-none">
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>
    </div>
  );
}
