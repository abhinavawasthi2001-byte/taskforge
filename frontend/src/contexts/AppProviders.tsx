import type { ReactNode } from 'react';

import { AuthProvider } from '@/contexts/AuthProvider';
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
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider>
      <AntdAppProvider>
        <QueryProvider>
          <AuthProvider>
            <WorkspaceProvider>
              <SidebarProvider>{children}</SidebarProvider>
            </WorkspaceProvider>
          </AuthProvider>
        </QueryProvider>
      </AntdAppProvider>
    </ThemeProvider>
  );
}
