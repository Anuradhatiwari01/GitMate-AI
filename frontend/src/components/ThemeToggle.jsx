import { Sun, Moon } from 'lucide-react';

/**
 * ThemeToggle — switches between light and dark mode.
 * Props: theme ('light' | 'dark'), onToggle (fn)
 */
export default function ThemeToggle({ theme, onToggle }) {
  return (
    <button
      id="theme-toggle"
      onClick={onToggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      className="
        relative p-2 rounded-lg
        text-gray-500 dark:text-gray-400
        hover:bg-gray-100 dark:hover:bg-gray-800
        transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-indigo-500/40
      "
    >
      <span
        className="block transition-transform duration-300"
        style={{ transform: theme === 'dark' ? 'rotate(0deg)' : 'rotate(180deg)' }}
      >
        {theme === 'dark'
          ? <Sun size={17} className="text-amber-400" />
          : <Moon size={17} className="text-indigo-500" />
        }
      </span>
    </button>
  );
}
