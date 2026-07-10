'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Flex, Skeleton } from 'antd';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { workspaceApi } from '@/services/workspace.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

type ViewState = 'joining' | 'joined' | 'failed';

/**
 * Reusable invite-link join, as opposed to /invitations/[token] which is a
 * single-use, single-email invitation. Joins immediately on load rather
 * than showing an accept/decline choice — the link itself is the intent.
 */
function JoinContent() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { switchWorkspace } = useWorkspaceContext();

  const [state, setState] = useState<ViewState>('joining');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    workspaceApi
      .joinViaLink(token)
      .then(async (member) => {
        // See workspaces/new/page.tsx — the switcher's list is cached and
        // won't include a workspace joined just now without this.
        await queryClient.invalidateQueries({ queryKey: ['workspaces', 'switcher'] });
        switchWorkspace(member.workspaceId);
        setState('joined');
      })
      .catch((error) => {
        setErrorMessage(getErrorMessage(error));
        setState('failed');
      });
  }, [token, switchWorkspace, queryClient]);

  if (state === 'joining') {
    return (
      <AuthLayout title="Joining workspace" subtitle="This will just take a moment">
        <Flex vertical gap={10} style={{ padding: '24px 0' }}>
          <Skeleton.Button active block style={{ height: 40 }} />
          <Skeleton.Button active block style={{ height: 40, width: '70%' }} />
        </Flex>
      </AuthLayout>
    );
  }

  if (state === 'joined') {
    return (
      <AuthLayout title="You're in!" subtitle="You've joined the workspace">
        <Flex vertical align="center" gap={16}>
          <CheckCircle2 size={48} style={{ color: 'var(--tf-color-success)' }} />
          <Button type="primary" onClick={() => router.replace(ROUTES.DASHBOARD)}>
            Go to dashboard
          </Button>
        </Flex>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="This link isn't valid" subtitle={errorMessage ?? undefined}>
      <Flex vertical align="center" gap={16}>
        <XCircle size={48} style={{ color: 'var(--tf-color-danger)' }} />
        <Button onClick={() => router.replace(ROUTES.DASHBOARD)}>Go to dashboard</Button>
      </Flex>
    </AuthLayout>
  );
}

export default function JoinPage() {
  return (
    <ProtectedRoute>
      <JoinContent />
    </ProtectedRoute>
  );
}
