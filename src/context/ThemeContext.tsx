import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { Theme } from '@/lib/types';

interface ThemeState {
  theme: Theme;
  largeText: boolean;
  reduceMotion: boolean;
  highContrast: boolean;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  setLargeText: (v: boolean) => void;
  setReduceMotion: (v: boolean) => void;
  setHighContrast: (v: boolean) => void;
}

const ThemeContext = createContext<ThemeState | undefined>(undefined);

const STORAGE_KEY = 'bloom_prefs';

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function savePrefs(p: Record<string, unknown>) {
  try {
    const cur = loadPrefs();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cur, ...p }));
  } catch { /* ignore */ }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const prefs = loadPrefs();
  const prefersDark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const [theme, setThemeState] = useState<Theme>(prefs.theme ?? (prefersDark ? 'dark' : 'light'));
  const [largeText, setLargeTextState] = useState<boolean>(prefs.largeText ?? false);
  const [reduceMotion, setReduceMotionState] = useState<boolean>(prefs.reduceMotion ?? false);
  const [highContrast, setHighContrastState] = useState<boolean>(prefs.highContrast ?? false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark'); else root.classList.remove('dark');
    savePrefs({ theme });
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.fontSize = largeText ? '112.5%' : '100%';
    savePrefs({ largeText });
  }, [largeText]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
    savePrefs({ reduceMotion });
  }, [reduceMotion]);

  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
    savePrefs({ highContrast });
  }, [highContrast]);

  const setTheme = useCallback((t: Theme) => setThemeState(t), []);
  const toggleTheme = useCallback(() => setThemeState((t) => (t === 'light' ? 'dark' : 'light')), []);
  const setLargeText = useCallback((v: boolean) => setLargeTextState(v), []);
  const setReduceMotion = useCallback((v: boolean) => setReduceMotionState(v), []);
  const setHighContrast = useCallback((v: boolean) => setHighContrastState(v), []);

  return (
    <ThemeContext.Provider value={{ theme, largeText, reduceMotion, highContrast, setTheme, toggleTheme, setLargeText, setReduceMotion, setHighContrast }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
