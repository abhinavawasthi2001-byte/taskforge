import type { ReactNode } from 'react';

import { AuthProvider } from '@/contexts/AuthProvider';
import { NotificationProvider } from '@/contexts/NotificationProvider';
import { ProjectProvider } from '@/contexts/ProjectProvider';
import { QueryProvider } from '@/contexts/QueryProvider';
import { SidebarProvider } from '@/contexts/SidebarProvider';
import { WorkspaceProvider } from '@/contexts/WorkspaceProvider';
import { AntdAppProvider } from '@/providers/AntdAppProvider';
import { ThemeProvider } from '@/theme/ThemeProvider';

interface AppProvidersProps {
  children: ReactNode;
}

/**
 * Single composition root for all app-wide providers.
 * The root layout imports only this component, so adding a new global
 * provider never requires touching layout.tsx.
 *
 * `NotificationProvider` (Phase 9) sits directly inside `AuthProvider` —
 * it needs `isAuthenticated` to know when to connect the shared socket,
 * but deliberately does NOT depend on the workspace/project providers
 * below it: notifications are user-scoped and must flow on every page,
 * including ones with no active workspace.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider>
      <AntdAppProvider>
        <QueryProvider>
          <AuthProvider>
            <NotificationProvider>
              <WorkspaceProvider>
                <ProjectProvider>
                  <SidebarProvider>{children}</SidebarProvider>
                </ProjectProvider>
              </WorkspaceProvider>
            </NotificationProvider>
          </AuthProvider>
        </QueryProvider>
      </AntdAppProvider>
    </ThemeProvider>
  );
}
