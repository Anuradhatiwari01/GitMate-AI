import { GitBranch } from 'lucide-react';
import { useTheme } from './hooks/useTheme';
import ThemeToggle from './components/ThemeToggle';
import ChatPage from './pages/ChatPage';

/**
 * App — root layout shell.
 *   - Owns theme state via useTheme (reads/writes localStorage)
 *   - Renders a fixed header bar (logo + ThemeToggle)
 *   - Delegates everything below to ChatPage
 */
export default function App() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100">

      {/* ── Header ──────────────────────────────────────────────── */}
      <header className="
        h-12 flex-shrink-0 z-10
        flex items-center justify-between px-4
        border-b border-gray-200 dark:border-gray-800
        bg-white/80 dark:bg-gray-900/80 backdrop-blur-md
      ">
        {/* Logo mark */}
        <div className="flex items-center gap-2">
          <div className="
            w-6 h-6 rounded-md flex-shrink-0
            bg-gradient-to-br from-indigo-500 to-purple-600
            flex items-center justify-center
            shadow-sm shadow-indigo-500/30
          ">
            <GitBranch size={12} className="text-white" />
          </div>
          <span className="text-sm font-bold tracking-tight text-gray-900 dark:text-white">
            GitMate AI
          </span>
          <span className="
            hidden sm:inline-block
            ml-1 px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider
            bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400
            border border-indigo-200 dark:border-indigo-900
          ">
            Beta
          </span>
        </div>

        {/* Theme toggle */}
        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>

      {/* ── Body (Sidebar + ChatWindow via ChatPage) ─────────────── */}
      <ChatPage />
    </div>
  );
}
