import { createContext, useContext } from 'react';

export interface SidebarContextValue {
  collapsed: boolean;
  toggleCollapsed: () => void;
}

export const SidebarContext = createContext<SidebarContextValue | null>(null);

/**
 * Reads the sidebar's collapsed state and toggle function, shared between
 * the Navbar's menu-toggle button and the Sidebar's own collapse control.
 * Must be used within `SidebarProvider`.
 */
export function useSidebar(): SidebarContextValue {
  const context = useContext(SidebarContext);

  if (!context) {
    throw new Error('useSidebar must be used within SidebarProvider');
  }

  return context;
}
