/**
 * SuggestionCard — a clickable quick-start prompt card shown on the welcome screen.
 * Props: icon (emoji), category (string), prompt (string), onClick (fn receiving prompt string)
 */
export default function SuggestionCard({ icon, category, prompt, onClick }) {
  return (
    <button
      onClick={() => onClick(prompt)}
      className="
        group flex flex-col gap-2.5 p-4 rounded-xl text-left w-full
        border border-gray-200 dark:border-gray-800
        bg-white dark:bg-gray-900/60
        hover:border-indigo-300 dark:hover:border-indigo-700/60
        hover:bg-indigo-50/60 dark:hover:bg-indigo-950/20
        hover:shadow-md hover:shadow-indigo-500/5
        transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-indigo-500/30
      "
    >
      <div className="flex items-center gap-2">
        <span className="text-base leading-none">{icon}</span>
        <span className="
          text-[10px] font-semibold uppercase tracking-wider
          text-indigo-600 dark:text-indigo-400
        ">
          {category}
        </span>
      </div>
      <p className="
        text-sm font-medium leading-snug
        text-gray-700 dark:text-gray-300
        group-hover:text-gray-900 dark:group-hover:text-white
        transition-colors duration-150
      ">
        {prompt}
      </p>
    </button>
  );
}
