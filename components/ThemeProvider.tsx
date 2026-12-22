'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import {
  getNextPuneTheme,
  parsePuneTheme,
  PUNE_THEME_META,
  THEME_STORAGE_KEY,
  type PuneTheme,
} from '@/lib/theme';

interface ThemeContextValue {
  theme: PuneTheme;
  mounted: boolean;
  setTheme: (next: PuneTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const listeners = new Set<() => void>();

function notifyThemeListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readClientTheme(): PuneTheme {
  if (typeof window === 'undefined') return 'day';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored) {
      return parsePuneTheme(stored);
    }
  } catch {
    // Fall back to DOM class check
  }
  return document.documentElement.classList.contains('dark') ? 'night' : 'day';
}

function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function subscribeMounted(): () => void {
  return () => {};
}

function applyThemeToDocument(theme: PuneTheme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'night');
  root.dataset.theme = theme;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', PUNE_THEME_META[theme].themeColor);
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore<PuneTheme>(
    subscribeTheme,
    readClientTheme,
    () => 'day'
  );
  const mounted = useSyncExternalStore<boolean>(
    subscribeMounted,
    () => true,
    () => false
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const setTheme = useCallback((next: PuneTheme) => {
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    notifyThemeListeners();
  }, []);

  const toggleTheme = useCallback(() => {
    const next = getNextPuneTheme(readClientTheme());
    setTheme(next);
  }, [setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, mounted, setTheme, toggleTheme }),
    [theme, mounted, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function usePuneTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('usePuneTheme must be used inside ThemeProvider');
  }
  return ctx;
}
