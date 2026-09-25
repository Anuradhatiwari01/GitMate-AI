import { useState } from 'react';
import { GitBranch, User, WifiOff, AlertTriangle, Copy, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

// ─── Syntax-highlighted code block with copy button ───────────────────────────

function CodeHighlighter({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable — fail silently
    }
  };

  const lang = language || 'text';

  return (
    <div className="
      my-3 rounded-xl overflow-hidden
      border border-gray-700/60
      shadow-lg shadow-black/20
      text-left
    ">
      {/* Header bar */}
      <div className="
        flex items-center justify-between px-4 py-2
        bg-[#1e1e1e] border-b border-gray-700/60
      ">
        <span className="text-[11px] font-mono font-medium text-gray-400 uppercase tracking-wider select-none">
          {lang}
        </span>
        <button
          onClick={handleCopy}
          title={copied ? 'Copied!' : 'Copy code'}
          className="
            flex items-center gap-1.5 px-2 py-1 rounded-md
            text-[11px] font-medium
            text-gray-400 hover:text-white
            hover:bg-white/10
            transition-all duration-200
            focus:outline-none
          "
        >
          {copied
            ? <><Check size={11} className="text-green-400" />Copied</>
            : <><Copy size={11} />Copy</>
          }
        </button>
      </div>

      {/* Code body */}
      <SyntaxHighlighter
        language={lang}
        style={vscDarkPlus}
        PreTag="div"
        customStyle={{
          margin: 0,
          padding: '1rem',
          borderRadius: 0,
          fontSize: '0.8125rem',
          lineHeight: '1.6',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// ─── Blockquote warning detection ────────────────────────────────────────────

function extractText(node) {
  if (typeof node === 'string') return node;
  if (Array.isArray(node))    return node.map(extractText).join('');
  if (node?.props?.children)  return extractText(node.props.children);
  return '';
}

function isWarning(children) {
  const text = extractText(children);
  return text.includes('⚠️') || /warning:/i.test(text);
}

// ─── ReactMarkdown component map ─────────────────────────────────────────────

const MD = {
  p({ children }) {
    return (
      <p className="text-sm leading-relaxed my-1.5 text-gray-800 dark:text-gray-200">
        {children}
      </p>
    );
  },

  h1({ children }) {
    return (
      <h2 className="text-base font-bold mt-5 mb-2 text-gray-900 dark:text-white tracking-tight">
        {children}
      </h2>
    );
  },

  h2({ children }) {
    return (
      <h3 className="text-sm font-bold mt-4 mb-1.5 text-gray-900 dark:text-white uppercase tracking-wide">
        {children}
      </h3>
    );
  },

  h3({ children }) {
    return (
      <h4 className="text-sm font-semibold mt-3 mb-1 text-gray-800 dark:text-gray-100">
        {children}
      </h4>
    );
  },

  // List markers come from CSS (list-disc / list-decimal) so <ol> keeps its
  // numbering — step-by-step fixes depend on the order being visible.
  ul({ children }) {
    return (
      <ul className="my-1.5 space-y-0.5 pl-5 list-disc marker:text-indigo-400">
        {children}
      </ul>
    );
  },

  ol({ children, start }) {
    return (
      <ol
        start={start}
        className="my-1.5 space-y-0.5 pl-5 list-decimal marker:text-indigo-400 marker:font-medium"
      >
        {children}
      </ol>
    );
  },

  li({ children }) {
    return (
      <li className="pl-1 text-sm text-gray-800 dark:text-gray-200 leading-relaxed">
        {children}
      </li>
    );
  },

  blockquote({ children }) {
    if (isWarning(children)) {
      return (
        <div className="
          flex items-start gap-2.5 my-2.5 px-3 py-2.5 rounded-lg
          bg-amber-50 dark:bg-amber-950/20
          border border-amber-200 dark:border-amber-800/40
          border-l-[3px] border-l-amber-400
        ">
          <AlertTriangle size={14} className="flex-shrink-0 mt-0.5 text-amber-500" />
          <div className="text-sm text-amber-800 dark:text-amber-300 leading-relaxed flex-1">
            {children}
          </div>
        </div>
      );
    }
    return (
      <blockquote className="
        border-l-2 border-indigo-400 pl-3 my-2
        text-sm text-gray-600 dark:text-gray-400 italic
        bg-gray-50 dark:bg-gray-900/50 py-1.5 rounded-r-lg
      ">
        {children}
      </blockquote>
    );
  },

  hr() {
    return <hr className="my-4 border-gray-200 dark:border-gray-700" />;
  },

  strong({ children }) {
    return (
      <strong className="font-semibold text-gray-900 dark:text-gray-100">
        {children}
      </strong>
    );
  },

  em({ children }) {
    return <em className="italic text-gray-700 dark:text-gray-300">{children}</em>;
  },

  a({ children, href }) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-indigo-500 dark:text-indigo-400 underline underline-offset-2 hover:text-indigo-600 transition-colors"
      >
        {children}
      </a>
    );
  },

  table({ children }) {
    return (
      <div className="my-3 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="w-full text-sm text-left">{children}</table>
      </div>
    );
  },

  thead({ children }) {
    return (
      <thead className="bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs uppercase tracking-wider">
        {children}
      </thead>
    );
  },

  tbody({ children }) {
    return <tbody className="divide-y divide-gray-200 dark:divide-gray-700">{children}</tbody>;
  },

  th({ children }) {
    return <th className="px-4 py-2 font-semibold">{children}</th>;
  },

  td({ children }) {
    return <td className="px-4 py-2 text-gray-800 dark:text-gray-200">{children}</td>;
  },

  // Strip the <pre> wrapper — CodeHighlighter provides its own container
  pre({ children }) {
    return <>{children}</>;
  },

  // Handles both inline code and fenced code blocks.
  // react-markdown v10 no longer passes an `inline` prop, so detect blocks
  // by content: a fenced block has a language-* className or ends in a
  // newline, while inline code never contains one. This keeps unlabeled
  // ``` blocks as real blocks with a copy button.
  code({ className, children }) {
    const match = /language-(\w+)/.exec(className || '');
    const text = String(children);

    if (match || text.includes('\n')) {
      return (
        <CodeHighlighter
          language={match?.[1]}
          code={text.replace(/\n$/, '')}
        />
      );
    }

    return (
      <code className="
        px-1.5 py-0.5 rounded
        bg-gray-200 dark:bg-gray-700
        text-indigo-600 dark:text-indigo-300
        text-[0.8em] font-mono leading-none break-words
      ">
        {children}
      </code>
    );
  },
};

// ─── Error bubble ─────────────────────────────────────────────────────────────

// 'network' = server unreachable; 'server' = server answered with an error.
// Messages saved before errorKind existed were all connection errors.
const ERROR_TYPES = {
  network: { title: 'Connection Error', Icon: WifiOff },
  server:  { title: 'Something Went Wrong', Icon: AlertTriangle },
};

function ErrorBubble({ message }) {
  const { title, Icon } = ERROR_TYPES[message.errorKind] ?? ERROR_TYPES.network;

  return (
    <div className="flex justify-center">
      <div className="
        flex items-start gap-3 px-4 py-3 rounded-2xl
        max-w-[90%] sm:max-w-[80%]
        bg-red-50 dark:bg-red-950/30
        border border-red-200 dark:border-red-800/50 shadow-sm
      ">
        <Icon size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-semibold text-red-600 dark:text-red-400 mb-0.5 uppercase tracking-wide">
            {title}
          </p>
          <p className="text-sm text-red-700 dark:text-red-300 leading-relaxed">
            {message.content}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── ChatMessage ──────────────────────────────────────────────────────────────

export default function ChatMessage({ message }) {
  if (message.role === 'error') return <ErrorBubble message={message} />;

  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 items-end ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>

      {/* Avatar */}
      <div className={`
        flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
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
      <div className={`flex flex-col gap-1 ${isUser ? 'items-end max-w-[75%]' : 'items-start flex-1 max-w-[88%]'}`}>
        <div className={`
          rounded-2xl text-sm overflow-hidden
          ${isUser
            ? 'px-4 py-3 bg-indigo-500 text-white rounded-tr-sm shadow-md shadow-indigo-500/20'
            : 'px-4 py-3.5 bg-gray-100 dark:bg-gray-800/70 rounded-tl-sm border border-gray-200 dark:border-gray-700/60'
          }
        `}>
          {isUser ? (
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          ) : (
            <div className="space-y-0.5">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={MD}>
                {message.content}
              </ReactMarkdown>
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
