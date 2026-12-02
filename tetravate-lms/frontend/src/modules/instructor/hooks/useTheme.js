import { useState, useEffect, useCallback } from 'react';

const THEME_STORAGE_KEY = 'tetravate_theme';
const THEME_CHANGE_EVENT = 'tetravate-theme-change';

function readStoredTheme() {
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyThemeToDocument(nextTheme) {
  const normalized = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', normalized);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return normalized;
}

export function useTheme() {
  const [theme, setThemeState] = useState(readStoredTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const syncFromExternal = (event) => {
      if (event?.type === THEME_CHANGE_EVENT) {
        const next = event.detail === 'dark' ? 'dark' : 'light';
        setThemeState((prev) => (prev === next ? prev : next));
        return;
      }
      if (event?.key === THEME_STORAGE_KEY) {
        const next = event.newValue === 'dark' ? 'dark' : 'light';
        applyThemeToDocument(next);
        setThemeState((prev) => (prev === next ? prev : next));
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, syncFromExternal);
    window.addEventListener('storage', syncFromExternal);
    return () => {
      window.removeEventListener(THEME_CHANGE_EVENT, syncFromExternal);
      window.removeEventListener('storage', syncFromExternal);
    };
  }, []);

  const setTheme = useCallback((valueOrUpdater) => {
    setThemeState((prev) => {
      const resolved =
        typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater;
      const normalized = applyThemeToDocument(resolved);
      window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: normalized }));
      return normalized;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, [setTheme]);

  return { theme, setTheme, toggleTheme };
}
