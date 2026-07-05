'use client';

import { ConfigProvider } from 'antd';
import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';

import { ThemeModeContext, type ResolvedThemeMode, type ThemeMode } from '@/theme/ThemeModeContext';
import { THEME_STORAGE_KEY } from '@/theme/themeStorage.constants';
import { darkTheme, lightTheme } from '@/theme/themes.config';

function getSystemPreference(): ResolvedThemeMode {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveMode(mode: ThemeMode): ResolvedThemeMode {
  return mode === 'system' ? getSystemPreference() : mode;
}

interface ThemeProviderProps {
  children: ReactNode;
}

/**
 * Single source of truth for both Ant Design theming (via `ConfigProvider`)
 * and our CSS-variable design system (via the `data-theme` attribute on
 * `<html>`). Persists the user's Light/Dark/System preference to
 * localStorage; `noFlashThemeScript` applies the stored preference before
 * hydration so there's no flash on load. `useLayoutEffect` (rather than
 * `useEffect`) re-syncs React state to that same pre-hydration value
 * before the browser paints, keeping Ant Design's own styling in step.
 */
export function ThemeProvider({ children }: ThemeProviderProps) {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [resolvedMode, setResolvedMode] = useState<ResolvedThemeMode>('light');

  useLayoutEffect(() => {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    const initialMode = stored ?? 'system';
    setModeState(initialMode);
    setResolvedMode(resolveMode(initialMode));
  }, []);

  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedMode);
  }, [resolvedMode]);

  useLayoutEffect(() => {
    if (mode !== 'system') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => setResolvedMode(getSystemPreference());

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    setResolvedMode(resolveMode(next));
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }, []);

  const contextValue = useMemo(
    () => ({ mode, resolvedMode, setMode }),
    [mode, resolvedMode, setMode],
  );

  return (
    <ThemeModeContext.Provider value={contextValue}>
      <ConfigProvider theme={resolvedMode === 'dark' ? darkTheme : lightTheme}>
        {children}
      </ConfigProvider>
    </ThemeModeContext.Provider>
  );
}
