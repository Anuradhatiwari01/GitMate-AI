/**
 * hooks/useLocalStorage.js
 *
 * A useState drop-in that reads the initial value from localStorage and
 * writes back on every change.
 *
 * Usage:
 *   const [value, setValue] = useLocalStorage('my-key', defaultValue);
 *
 * Safe with any JSON-serializable value. Storage quota errors are caught and
 * logged rather than propagated so the app keeps working even when storage
 * is full or unavailable (e.g., private-browsing mode).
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

// ─── Storage key registry ─────────────────────────────────────────────────────

/**
 * gitmate_sessions  — unified array of { id, title, messages[] }
 * gitmate_active_id — currently selected chat ID string
 *
 * Legacy keys (gitmate_chat_history, gitmate_sidebar_chats) are also cleared
 * by clearAllStorage() for users upgrading from the old single-session model.
 */
export const STORAGE_KEYS = {
  SESSIONS:  'gitmate_sessions',
  ACTIVE_ID: 'gitmate_active_id',
};

export function clearAllStorage() {
  const allKeys = [
    ...Object.values(STORAGE_KEYS),
    // Legacy keys from earlier single-session implementation
    'gitmate_chat_history',
    'gitmate_sidebar_chats',
    'gitmate_active_chat_id',
  ];
  allKeys.forEach(key => {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  });
}
