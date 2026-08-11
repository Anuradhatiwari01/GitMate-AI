import { GitBranch, User, AlertTriangle } from 'lucide-react';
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
 * Renders inline markdown spans: **bold**, `code`, plain text.
 * Does NOT handle headings — those are handled at the block level.
 */
function renderInline(text, keyPrefix) {
  // Split on **bold** and `inline code` markers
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

/**
 * Classifies a single text line into a block type.
 * Returns { type, content } where content is the stripped text.
 */
function classifyLine(line) {
  if (!line.trim())                     return { type: 'blank' };
  if (line.match(/^-{3,}$/) ||
      line.match(/^\*{3,}$/))           return { type: 'hr' };
  if (line.startsWith('# '))            return { type: 'h1', content: line.slice(2) };
  if (line.startsWith('## '))           return { type: 'h2', content: line.slice(3) };
  if (line.startsWith('### '))          return { type: 'h3', content: line.slice(4) };
  // Standalone bold lines like **What happened?** — render as a heading-style bold paragraph
  if (/^\*\*[^*]+\*\*[:\s]*$/.test(line.trim())) return { type: 'bold-heading', content: line.trim() };
  if (line.startsWith('> '))            return { type: 'blockquote', content: line.slice(2) };
  if (line.match(/^[-*] /))             return { type: 'bullet', content: line.slice(2) };
  if (line.match(/^\d+\. /))            return {
    type: 'numbered',
    num: line.match(/^(\d+)\./)[1],
    content: line.replace(/^\d+\. /, ''),
  };
  return { type: 'paragraph', content: line };
}

/**
 * Detects if a blockquote line is a warning (contains ⚠️ or "Warning:").
 */
function isWarningLine(text) {
  return text.includes('⚠️') || /warning:/i.test(text);
}

/**
 * Renders a block of plain text with full Markdown-lite support:
 *  - Blank lines → spacing
 *  - --- / *** → horizontal rule
 *  - #, ##, ### headings
 *  - **Standalone bold line** → bold section heading
 *  - > blockquotes (with ⚠️ warning styling)
 *  - - / * bullets and numbered lists
 *  - Inline **bold** and `code` within any line
 */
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
        elements.push(
          <hr key={key} className="my-3 border-gray-200 dark:border-gray-700" />
        );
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

      // **What happened?** style — bold standalone lines used as section headers in error analysis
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
            {warn && (
              <AlertTriangle
                size={14}
                className="flex-shrink-0 mt-0.5 text-amber-500"
              />
            )}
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

      default: // paragraph
        elements.push(
          <p key={key} className="text-sm leading-relaxed my-0.5 text-gray-800 dark:text-gray-200">
            {renderInline(classified.content, key)}
          </p>
        );
    }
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
