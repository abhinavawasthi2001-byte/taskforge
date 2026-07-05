import { createContext, useContext } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedThemeMode = 'light' | 'dark';

export interface ThemeModeContextValue {
  /** The user's stored preference — may be 'system'. */
  mode: ThemeMode;
  /** The actual theme currently applied (system resolved to light/dark). */
  resolvedMode: ResolvedThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

/**
 * Reads the current theme preference/resolved theme and a setter.
 * Must be used within `ThemeProvider`.
 */
export function useThemeMode(): ThemeModeContextValue {
  const context = useContext(ThemeModeContext);

  if (!context) {
    throw new Error('useThemeMode must be used within ThemeProvider');
  }

  return context;
}
