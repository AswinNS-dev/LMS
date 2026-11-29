import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'tetravate_learner_theme';
const subscribers = new Set();

function readStoredTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

let currentTheme = readStoredTheme();

function publish() {
  subscribers.forEach((subscriber) => subscriber());
}

function applyTheme(theme) {
  currentTheme = theme === 'dark' ? 'dark' : 'light';
  try {
    localStorage.setItem(STORAGE_KEY, currentTheme);
  } catch {
    // Private browsing / storage disabled: theme still applies for this session.
  }
  document.documentElement.setAttribute('data-theme', currentTheme);
  publish();
}

function subscribe(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

function getSnapshot() {
  return currentTheme;
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, () => 'light');

  const setTheme = useCallback((next) => {
    applyTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  }, []);

  return { theme, setTheme, toggleTheme };
}
