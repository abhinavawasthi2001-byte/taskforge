'use client';

import { Flex, Skeleton, Typography } from 'antd';

interface LoaderProps {
  /** Fills the viewport height instead of just its parent container. */
  fullScreen?: boolean;
  description?: string;
}

/**
 * Full-region loading state — a shimmering content placeholder within its
 * container (or the viewport, with `fullScreen`), instead of a bare spinner.
 * Use for whole-page/whole-section loading.
 */
export function Loader({ fullScreen = false, description }: LoaderProps) {
  return (
    <Flex
      vertical
      justify={fullScreen ? 'center' : 'flex-start'}
      style={{
        minHeight: fullScreen ? '100vh' : '200px',
        width: '100%',
        padding: fullScreen ? '48px 24px' : '24px 0',
      }}
    >
      <div style={{ width: '100%', maxWidth: fullScreen ? 480 : undefined, margin: fullScreen ? '0 auto' : 0 }}>
        {description && (
          <Typography.Text
            type="secondary"
            style={{ fontSize: 12.5, display: 'block', marginBottom: 12 }}
          >
            {description}
          </Typography.Text>
        )}
        <Skeleton active title={{ width: '35%' }} paragraph={{ rows: 3, width: ['90%', '75%', '60%'] }} />
      </div>
    </Flex>
  );
}
