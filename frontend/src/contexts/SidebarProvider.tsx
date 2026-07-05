'use client';

import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';

import { SidebarContext } from '@/contexts/SidebarContext';

const SIDEBAR_STORAGE_KEY = 'taskforge-sidebar-collapsed';

interface SidebarProviderProps {
  children: ReactNode;
}

export function SidebarProvider({ children }: SidebarProviderProps) {
  const [collapsed, setCollapsed] = useState(false);

  useLayoutEffect(() => {
    setCollapsed(window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1');
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
      return next;
    });
  }, []);

  const contextValue = useMemo(
    () => ({ collapsed, toggleCollapsed }),
    [collapsed, toggleCollapsed],
  );

  return <SidebarContext.Provider value={contextValue}>{children}</SidebarContext.Provider>;
}
