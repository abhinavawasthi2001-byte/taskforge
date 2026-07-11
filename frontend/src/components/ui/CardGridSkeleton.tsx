'use client';

import { Col, Flex, Row, Skeleton } from 'antd';

import { Card } from '@/components/ui/Card';

interface CardGridSkeletonProps {
  count?: number;
}

/** Grid of card-shaped placeholders matching `WorkspaceCard`/`ProjectCard`'s layout (avatar, title, description, badge row). */
export function CardGridSkeleton({ count = 8 }: CardGridSkeletonProps) {
  return (
    <Row gutter={[16, 16]}>
      {Array.from({ length: count }).map((_, index) => (
        <Col key={index} xs={24} sm={12} md={8} lg={6}>
          <Card
            style={{ borderRadius: 'var(--tf-radius-card)' }}
            styles={{ body: { padding: 'var(--tf-space-5)' } }}
          >
            <Flex vertical gap={12}>
              <Skeleton.Avatar active size={44} shape="square" style={{ borderRadius: 'var(--tf-radius-card)' }} />
              <Flex vertical gap={6}>
                <Skeleton.Input active size="small" style={{ width: '70%' }} />
                <Skeleton.Input active size="small" style={{ width: '90%' }} />
              </Flex>
              <Flex gap={8}>
                <Skeleton.Button active size="small" style={{ width: 60 }} />
                <Skeleton.Button active size="small" style={{ width: 70 }} />
              </Flex>
            </Flex>
          </Card>
        </Col>
      ))}
    </Row>
  );
}
