'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { SessionCard } from '@/components/auth/SessionCard';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { ROUTES } from '@/constants/routes.constants';
import { useAuth } from '@/contexts/AuthContext';
import { useSessions } from '@/hooks/useSessions';
import { authApi } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

export default function SessionsPage() {
  const { data: sessions, isLoading } = useSessions();
  const { logoutAll } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      await authApi.revokeSession(sessionId);
      await queryClient.invalidateQueries({ queryKey: ['auth-sessions'] });
      messageHelper.success('Session logged out');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAll = async () => {
    try {
      await logoutAll();
      router.replace(ROUTES.LOGIN);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Active Devices"
        subtitle="Manage where you're signed in"
        extra={
          <Popconfirm
            title="Log out everywhere?"
            description="This ends every session, including this one."
            okText="Log out all"
            onConfirm={handleLogoutAll}
          >
            <Button danger>Log out all devices</Button>
          </Popconfirm>
        }
      />

      <DashboardCard>
        {isLoading ? (
          <ListRowsSkeleton rows={4} avatarSize={40} lines={2} trailing />
        ) : !sessions || sessions.length === 0 ? (
          <EmptyState description="No active sessions" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--tf-space-3)' }}>
            {sessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                onRevoke={handleRevoke}
                isRevoking={revokingId === session.id}
              />
            ))}
          </div>
        )}
      </DashboardCard>
    </div>
  );
}
