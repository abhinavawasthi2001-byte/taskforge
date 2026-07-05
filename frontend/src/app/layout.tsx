import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { AppProviders } from '@/contexts/AppProviders';
import { env } from '@/constants/env.constants';
import { AntdRegistryProvider } from '@/providers/AntdRegistryProvider';
import { noFlashThemeScript } from '@/theme/noFlashThemeScript';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: env.appName,
  description: 'Enterprise issue tracking platform',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: noFlashThemeScript }} />
      </head>
      <body>
        <AntdRegistryProvider>
          <AppProviders>{children}</AppProviders>
        </AntdRegistryProvider>
      </body>
    </html>
  );
}
