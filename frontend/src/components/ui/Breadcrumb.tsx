'use client';

import { Breadcrumb as AntBreadcrumb, type BreadcrumbProps } from 'antd';

export type { BreadcrumbProps };

export function Breadcrumb(props: BreadcrumbProps) {
  return <AntBreadcrumb {...props} />;
}
