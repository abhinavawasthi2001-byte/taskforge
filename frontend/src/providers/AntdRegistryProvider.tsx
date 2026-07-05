'use client';

import { AntdRegistry } from '@ant-design/nextjs-registry';
import type { ReactNode } from 'react';

interface AntdRegistryProviderProps {
  children: ReactNode;
}

/**
 * Extracts Ant Design's runtime-generated (cssinjs) styles during SSR and
 * injects them into the initial HTML response, preventing the unstyled
 * flash that would otherwise occur with the App Router's streaming render.
 * Must wrap the tree as close to `<body>` as possible.
 */
export function AntdRegistryProvider({ children }: AntdRegistryProviderProps) {
  return <AntdRegistry>{children}</AntdRegistry>;
}
