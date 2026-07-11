import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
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

/**
 * Design System v2.0 — Geist is the product typeface (Inter, then the
 * system stack, as fallbacks; see `theme/tokens.constants.ts`). Loaded via
 * `next/font/google` (self-hosted at build time, zero runtime request) as
 * CSS variables rather than a `className` on `<body>`, so both Ant
 * Design's `ConfigProvider` font token and this app's own
 * `--tf-font-family` custom property can reference the same
 * `--font-geist-sans` var without a second font-loading mechanism.
 */
const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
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
