import { GitBranch, User } from 'lucide-react';
import CodeBlock from './CodeBlock';

// ─── Markdown-lite parser ────────────────────────────────────────────────────

/**
 * Splits raw content into alternating text/code segments.
 * Handles fenced code blocks: ```lang\n...\n```
 */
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

/**
 * Renders inline markdown: **bold**, `code`, plain text.
 */
function renderInline(text, keyPrefix) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    const key = `${keyPrefix}-inline-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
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
            text-[0.8em] font-mono
          "
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

/**
 * Renders a block of text with support for:
 *  - Blank lines → spacing
 *  - # / ## headings
 *  - > blockquotes
 *  - - / * bullet lists
 *  - Numbered lists (1. 2. ...)
 *  - ⚠️ warning lines (lines starting with >)
 *  - Inline bold + inline code
 */
function renderTextBlock(text, blockKey) {
  const lines = text.split('\n');
  const elements = [];

  lines.forEach((line, i) => {
    const key = `${blockKey}-line-${i}`;

    if (!line.trim()) {
      elements.push(<div key={key} className="h-2" />);
      return;
    }

    if (line.startsWith('# ')) {
      elements.push(
        <h2 key={key} className="text-base font-bold mt-3 mb-1 text-gray-900 dark:text-gray-100">
          {renderInline(line.slice(2), key)}
        </h2>
      );
      return;
    }

    if (line.startsWith('## ') || line.startsWith('**') && line.endsWith('**')) {
      const content = line.startsWith('## ') ? line.slice(3) : line;
      elements.push(
        <h3 key={key} className="text-sm font-semibold mt-2.5 mb-0.5 text-gray-900 dark:text-gray-100">
          {renderInline(content, key)}
        </h3>
      );
      return;
    }

    if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={key}
          className="
            flex items-start gap-2 my-1.5 pl-3
            border-l-2 border-amber-400
            text-gray-600 dark:text-gray-400
            text-sm italic
          "
        >
          {renderInline(line.slice(2), key)}
        </blockquote>
      );
      return;
    }

    if (line.match(/^[-*] /)) {
      elements.push(
        <div key={key} className="flex gap-2 my-0.5 text-sm">
          <span className="text-indigo-400 mt-0.5 flex-shrink-0 select-none">•</span>
          <span className="leading-relaxed">{renderInline(line.slice(2), key)}</span>
        </div>
      );
      return;
    }

    if (line.match(/^\d+\. /)) {
      const num = line.match(/^(\d+)\. /)[1];
      elements.push(
        <div key={key} className="flex gap-2 my-0.5 text-sm">
          <span className="text-indigo-400 flex-shrink-0 font-mono text-xs mt-0.5 w-4 text-right select-none">
            {num}.
          </span>
          <span className="leading-relaxed">{renderInline(line.replace(/^\d+\. /, ''), key)}</span>
        </div>
      );
      return;
    }

    elements.push(
      <p key={key} className="text-sm leading-relaxed my-0.5">
        {renderInline(line, key)}
      </p>
    );
  });

  return elements;
}

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * ChatMessage — renders a single user or AI message bubble.
 * Props: message { id, role ('user'|'assistant'), content, timestamp }
 */
export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';
  const segments = isUser ? null : parseSegments(message.content);

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>

      {/* Avatar */}
      <div className={`
        flex-shrink-0 w-8 h-8 rounded-full
        flex items-center justify-center
        ${isUser
          ? 'bg-indigo-500'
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
            <div>
              {segments.map((seg, i) =>
                seg.type === 'code' ? (
                  <CodeBlock key={i} code={seg.content} language={seg.language} />
                ) : (
                  <div key={i}>{renderTextBlock(seg.content, `${message.id}-seg-${i}`)}</div>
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
