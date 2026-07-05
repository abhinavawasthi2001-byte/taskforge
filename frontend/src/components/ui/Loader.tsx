'use client';

import { Flex } from 'antd';

import { Spinner } from '@/components/ui/Spinner';

interface LoaderProps {
  /** Fills the viewport height instead of just its parent container. */
  fullScreen?: boolean;
  description?: string;
}

/**
 * Full-region loading state — centers a Spinner within its container
 * (or the viewport, with `fullScreen`). Use for whole-page/whole-section
 * loading; use `Spinner` directly for inline loading indicators.
 */
export function Loader({ fullScreen = false, description }: LoaderProps) {
  return (
    <Flex
      align="center"
      justify="center"
      style={{ minHeight: fullScreen ? '100vh' : '200px', width: '100%' }}
    >
      <Spinner size="large" spinning description={description}>
        <div style={{ padding: 48 }} />
      </Spinner>
    </Flex>
  );
}
