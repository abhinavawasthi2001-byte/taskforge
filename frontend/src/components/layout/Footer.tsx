'use client';

import { Layout, Typography } from 'antd';

import { env } from '@/constants/env.constants';

/**
 * Application-wide footer. Currently static; extend with links/legal
 * copy as the product grows.
 */
export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <Layout.Footer
      style={{
        textAlign: 'center',
        borderTop: '1px solid var(--tf-color-border)',
        padding: 'var(--tf-space-4)',
      }}
    >
      <Typography.Text type="secondary">
        &copy; {currentYear} {env.appName}. All rights reserved.
      </Typography.Text>
    </Layout.Footer>
  );
}
