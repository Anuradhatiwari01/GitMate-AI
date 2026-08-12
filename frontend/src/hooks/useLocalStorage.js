/**
 * hooks/useLocalStorage.js
 *
 * A useState drop-in that reads the initial value from localStorage and
 * writes back on every change.
 *
 * Usage:
 *   const [value, setValue] = useLocalStorage('my-key', defaultValue);
 *
 * The hook is safe to use with any JSON-serializable value (arrays, objects,
 * strings, numbers, null). Storage quota errors are caught and logged rather
 * than propagated, so the app keeps working even if storage is full or
 * unavailable (e.g., in a private-browsing mode that blocks localStorage).
 */

import { useState, useEffect } from 'react';

export function useLocalStorage(key, defaultValue) {
  // Lazy initializer — runs once on mount, never on re-render
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : defaultValue;
    } catch (err) {
      console.warn(`[useLocalStorage] Failed to read "${key}" from localStorage:`, err);
      return defaultValue;
    }
  });

  // Persist every time the value changes
  useEffect(() => {
    try {
      if (storedValue === null || storedValue === undefined) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(storedValue));
      }
    } catch (err) {
      // QuotaExceededError or similar — app keeps working, data just won't persist
      console.warn(`[useLocalStorage] Failed to write "${key}" to localStorage:`, err);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}

/**
 * Removes all GitMate-owned localStorage keys in one call.
 * Used by the "Clear History" action.
 */
export const STORAGE_KEYS = {
  MESSAGES:   'gitmate_chat_history',
  CHATS:      'gitmate_sidebar_chats',
  ACTIVE_ID:  'gitmate_active_chat_id',
};

export function clearAllStorage() {
  Object.values(STORAGE_KEYS).forEach(key => {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  });
}
