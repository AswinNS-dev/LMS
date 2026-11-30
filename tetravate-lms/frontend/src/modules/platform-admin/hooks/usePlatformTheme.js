import { useState, useEffect } from 'react';

const STORAGE_KEY = 'tetravate_pa_theme_mode';

function resolveTheme(mode) {
  if (mode === 'system') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return mode === 'dark' ? 'dark' : 'light';
}

export function usePlatformTheme() {
  const [themeMode, setThemeMode] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    const globalSaved = localStorage.getItem('tetravate_theme');
    return globalSaved === 'dark' ? 'dark' : 'light';
  });

  const [resolvedTheme, setResolvedTheme] = useState(() => resolveTheme(themeMode));

  useEffect(() => {
    const apply = () => {
      const next = resolveTheme(themeMode);
      setResolvedTheme(next);
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem(STORAGE_KEY, themeMode);
      localStorage.setItem('tetravate_theme', next);
    };

    apply();

    if (themeMode === 'system' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply();
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    return undefined;
  }, [themeMode]);

  const toggleTheme = () => {
    setThemeMode((prev) => (resolveTheme(prev) === 'dark' ? 'light' : 'dark'));
  };

  return {
    themeMode,
    resolvedTheme,
    isDark: resolvedTheme === 'dark',
    setThemeMode,
    toggleTheme,
  };
}
