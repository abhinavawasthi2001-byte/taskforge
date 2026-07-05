'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Flex } from 'antd';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

import { AuthLayout } from '@/components/auth/AuthLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/routes.constants';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { workspaceApi } from '@/services/workspace.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

type ViewState = 'idle' | 'busy' | 'accepted' | 'rejected' | 'failed';

/**
 * Requires auth (the backend matches the invitation's email against the
 * signed-in user) — wrapped in `ProtectedRoute` so an unauthenticated
 * visitor is bounced to /login?next=... and lands back here after
 * signing in, same as any other protected page.
 */
function InvitationContent() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { switchWorkspace } = useWorkspaceContext();

  const [state, setState] = useState<ViewState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAccept = async () => {
    setState('busy');
    try {
      const member = await workspaceApi.acceptInvitation(token);
      // See workspaces/new/page.tsx — the switcher's list is cached and
      // won't include a workspace joined just now without this.
      await queryClient.invalidateQueries({ queryKey: ['workspaces', 'switcher'] });
      switchWorkspace(member.workspaceId);
      setState('accepted');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setState('failed');
    }
  };

  const handleReject = async () => {
    setState('busy');
    try {
      await workspaceApi.rejectInvitation(token);
      setState('rejected');
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setState('failed');
    }
  };

  if (state === 'accepted') {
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

  if (state === 'rejected') {
    return (
      <AuthLayout title="Invitation declined" subtitle="You can ask for a new invite anytime">
        <Flex justify="center">
          <Button onClick={() => router.replace(ROUTES.DASHBOARD)}>Go to dashboard</Button>
        </Flex>
      </AuthLayout>
    );
  }

  if (state === 'failed') {
    return (
      <AuthLayout title="Something went wrong" subtitle={errorMessage ?? undefined}>
        <Flex vertical align="center" gap={16}>
          <XCircle size={48} style={{ color: 'var(--tf-color-danger)' }} />
          <Button onClick={() => router.replace(ROUTES.DASHBOARD)}>Go to dashboard</Button>
        </Flex>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Workspace invitation" subtitle="You've been invited to join a workspace">
      <Flex gap={12} justify="center">
        <Button onClick={handleReject} loading={state === 'busy'}>
          Decline
        </Button>
        <Button type="primary" onClick={handleAccept} loading={state === 'busy'}>
          Accept invitation
        </Button>
      </Flex>
    </AuthLayout>
  );
}

export default function InvitationPage() {
  return (
    <ProtectedRoute>
      <InvitationContent />
    </ProtectedRoute>
  );
}
