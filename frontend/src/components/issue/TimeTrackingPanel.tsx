'use client';

import { Flex, Typography } from 'antd';
import { Pause, Play, Square } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { messageHelper } from '@/components/ui/messageHelper';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useIssueTimeLogs, useRunningTimer } from '@/hooks/useIssueTimeLogs';
import { issueApi } from '@/services/issue.service';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';

interface TimeTrackingPanelProps {
  issueId: string;
  originalEstimateMinutes: number | null;
  remainingEstimateMinutes: number | null;
  loggedMinutes: number;
}

function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function ElapsedTimer({ startedAt }: { startedAt: string }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(interval);
  }, []);
  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000),
  );
  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const ss = String(elapsedSeconds % 60).padStart(2, '0');
  return (
    <Typography.Text strong style={{ fontFamily: 'monospace', fontSize: 16 }}>
      {mm}:{ss}
    </Typography.Text>
  );
}

export function TimeTrackingPanel({
  issueId,
  originalEstimateMinutes,
  remainingEstimateMinutes,
  loggedMinutes,
}: TimeTrackingPanelProps) {
  const { data: running, refetch: refetchRunning } = useRunningTimer(issueId);
  const { data: logsPage, refetch: refetchLogs } = useIssueTimeLogs(issueId);
  const [manualMinutes, setManualMinutes] = useState('');
  const [manualDescription, setManualDescription] = useState('');

  const refreshAll = () => {
    refetchRunning();
    refetchLogs();
  };

  const startTimer = async () => {
    try {
      await issueApi.startTimer(issueId);
      refreshAll();
    } catch {
      messageHelper.error('Could not start timer');
    }
  };

  const stopTimer = async (action: 'pause' | 'stop') => {
    const fn = action === 'pause' ? issueApi.pauseTimer : issueApi.stopTimer;
    await fn(issueId);
    refreshAll();
  };

  const logManual = async () => {
    const minutes = Number(manualMinutes);
    if (!minutes || minutes <= 0) return;
    await issueApi.logManualTime(issueId, { minutes, description: manualDescription });
    setManualMinutes('');
    setManualDescription('');
    refreshAll();
  };

  return (
    <Flex vertical gap={16}>
      <Flex gap={24}>
        <Flex vertical>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            LOGGED
          </Typography.Text>
          <Typography.Text strong>{formatMinutes(loggedMinutes)}</Typography.Text>
        </Flex>
        <Flex vertical>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            ORIGINAL ESTIMATE
          </Typography.Text>
          <Typography.Text strong>
            {originalEstimateMinutes ? formatMinutes(originalEstimateMinutes) : '—'}
          </Typography.Text>
        </Flex>
        <Flex vertical>
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>
            REMAINING
          </Typography.Text>
          <Typography.Text strong>
            {remainingEstimateMinutes !== null ? formatMinutes(remainingEstimateMinutes) : '—'}
          </Typography.Text>
        </Flex>
      </Flex>

      <Flex
        align="center"
        gap={12}
        style={{ padding: 12, borderRadius: 8, background: 'var(--tf-color-bg-subtle)' }}
      >
        {running ? (
          <>
            <ElapsedTimer startedAt={running.startedAt!} />
            <Button icon={<Pause size={14} />} onClick={() => stopTimer('pause')}>
              Pause
            </Button>
            <Button type="primary" icon={<Square size={14} />} onClick={() => stopTimer('stop')}>
              Stop
            </Button>
          </>
        ) : (
          <Button type="primary" icon={<Play size={14} />} onClick={startTimer}>
            Start Timer
          </Button>
        )}
      </Flex>

      <Flex gap={8}>
        <Input
          placeholder="Minutes"
          type="number"
          value={manualMinutes}
          onChange={(event) => setManualMinutes(event.target.value)}
          style={{ width: 100 }}
        />
        <Input
          placeholder="What did you work on?"
          value={manualDescription}
          onChange={(event) => setManualDescription(event.target.value)}
        />
        <Button onClick={logManual}>Log Time</Button>
      </Flex>

      <Flex vertical gap={8}>
        <Typography.Text strong style={{ fontSize: 12.5 }}>
          Time History
        </Typography.Text>
        {(logsPage?.items ?? []).length === 0 ? (
          <EmptyState description="No time logged yet" />
        ) : (
          (logsPage?.items ?? []).map((log) => (
            <Flex key={log.id} align="center" gap={10}>
              <UserAvatar user={log.user} size={24} />
              <Typography.Text style={{ fontSize: 13, flex: 1 }}>
                {log.type === 'timer' ? 'Timer session' : log.description || 'Manual entry'}
              </Typography.Text>
              <Typography.Text strong style={{ fontSize: 12.5 }}>
                {log.minutes ? formatMinutes(log.minutes) : '—'}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
                {formatRelativeTime(log.createdAt)}
              </Typography.Text>
            </Flex>
          ))
        )}
      </Flex>
    </Flex>
  );
}
