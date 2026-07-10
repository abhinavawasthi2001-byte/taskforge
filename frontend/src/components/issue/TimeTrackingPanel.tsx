'use client';

import { Flex, InputNumber, Typography } from 'antd';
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
  /** Fired after any mutation (manual log, timer stop) that changes the issue's own `loggedMinutes`/`remainingEstimateMinutes` fields, so the parent can refetch the issue and keep those props (not owned by this component) in sync. */
  onLogged?: () => void;
}

/** Formats minutes as e.g. "2h 30m" — used for every duration in this panel (estimates, history, and the live totals). */
function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Flex vertical style={{ flex: 1, minWidth: 0 }}>
      <Typography.Text
        type="secondary"
        style={{ fontSize: 10.5, whiteSpace: 'nowrap', letterSpacing: 0.3 }}
      >
        {label}
      </Typography.Text>
      <Typography.Text strong ellipsis style={{ fontSize: 14 }}>
        {value}
      </Typography.Text>
    </Flex>
  );
}

/** `whiteSpace: 'nowrap'` here is load-bearing — this panel lives in a ~280px sidebar column, and without it the flex container wraps the clock mid-digit ("00:0" / "4"). */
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
    <Typography.Text
      strong
      style={{ fontFamily: 'monospace', fontSize: 22, whiteSpace: 'nowrap', lineHeight: 1 }}
    >
      {mm}:{ss}
    </Typography.Text>
  );
}

export function TimeTrackingPanel({
  issueId,
  originalEstimateMinutes,
  remainingEstimateMinutes,
  loggedMinutes,
  onLogged,
}: TimeTrackingPanelProps) {
  const { data: running, refetch: refetchRunning } = useRunningTimer(issueId);
  const { data: logsPage, refetch: refetchLogs } = useIssueTimeLogs(issueId);
  const [manualHours, setManualHours] = useState<number | null>(null);
  const [manualMinutes, setManualMinutes] = useState<number | null>(null);
  const [manualDescription, setManualDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [timerActionLoading, setTimerActionLoading] = useState(false);

  // The issue's own `loggedMinutes` (used for ORIGINAL ESTIMATE/REMAINING context) only updates
  // once the parent refetches the issue — `onLogged` asks it to. The "logged" figure shown here,
  // though, is summed directly from this component's own (already-fetched) time-log page, so it's
  // never stale waiting on a parent round-trip.
  const totalLoggedFromHistory = (logsPage?.items ?? []).reduce(
    (sum, log) => sum + (log.minutes ?? 0),
    0,
  );

  const refreshAll = () => {
    refetchRunning();
    refetchLogs();
    onLogged?.();
  };

  const startTimer = async () => {
    setTimerActionLoading(true);
    try {
      await issueApi.startTimer(issueId);
      refreshAll();
    } catch {
      messageHelper.error('Could not start timer');
    } finally {
      setTimerActionLoading(false);
    }
  };

  const stopTimer = async (action: 'pause' | 'stop') => {
    setTimerActionLoading(true);
    try {
      const fn = action === 'pause' ? issueApi.pauseTimer : issueApi.stopTimer;
      await fn(issueId);
      refreshAll();
    } catch {
      messageHelper.error('Could not stop timer');
    } finally {
      setTimerActionLoading(false);
    }
  };

  const logManual = async () => {
    const totalMinutes = Math.round((manualHours ?? 0) * 60 + (manualMinutes ?? 0));
    if (totalMinutes <= 0) {
      messageHelper.error('Enter hours and/or minutes greater than 0');
      return;
    }

    setSubmitting(true);
    try {
      await issueApi.logManualTime(issueId, { minutes: totalMinutes, description: manualDescription });
      setManualHours(null);
      setManualMinutes(null);
      setManualDescription('');
      refreshAll();
    } catch {
      messageHelper.error('Could not log time');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex vertical gap={16}>
      <Flex gap={8}>
        <Stat label="LOGGED" value={formatMinutes(totalLoggedFromHistory || loggedMinutes)} />
        <Stat
          label="ESTIMATE"
          value={originalEstimateMinutes ? formatMinutes(originalEstimateMinutes) : '—'}
        />
        <Stat
          label="REMAINING"
          value={remainingEstimateMinutes !== null ? formatMinutes(remainingEstimateMinutes) : '—'}
        />
      </Flex>

      <Flex
        vertical
        gap={10}
        align="center"
        style={{ padding: '14px 12px', borderRadius: 8, background: 'var(--tf-color-bg-subtle)' }}
      >
        {running && <ElapsedTimer startedAt={running.startedAt!} />}
        <Flex gap={8} wrap="wrap" justify="center">
          {running ? (
            <>
              <Button
                icon={<Pause size={14} />}
                loading={timerActionLoading}
                onClick={() => stopTimer('pause')}
              >
                Pause
              </Button>
              <Button
                type="primary"
                icon={<Square size={14} />}
                loading={timerActionLoading}
                onClick={() => stopTimer('stop')}
              >
                Stop
              </Button>
            </>
          ) : (
            <Button
              type="primary"
              icon={<Play size={14} />}
              loading={timerActionLoading}
              onClick={startTimer}
              block
            >
              Start Timer
            </Button>
          )}
        </Flex>
      </Flex>

      <Flex vertical gap={8}>
        <Typography.Text type="secondary" style={{ fontSize: 11, letterSpacing: 0.3 }}>
          LOG TIME MANUALLY
        </Typography.Text>
        <Flex gap={8}>
          <InputNumber
            placeholder="0"
            addonAfter="h"
            min={0}
            value={manualHours}
            onChange={(value) => setManualHours(value)}
            style={{ flex: 1, minWidth: 0 }}
          />
          <InputNumber
            placeholder="0"
            addonAfter="m"
            min={0}
            max={59}
            value={manualMinutes}
            onChange={(value) => setManualMinutes(value)}
            style={{ flex: 1, minWidth: 0 }}
          />
        </Flex>
        <Input
          placeholder="What did you work on? (optional)"
          value={manualDescription}
          onChange={(event) => setManualDescription(event.target.value)}
        />
        <Button loading={submitting} onClick={logManual} block>
          Log Time
        </Button>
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
              <Typography.Text ellipsis style={{ fontSize: 13, flex: 1, minWidth: 0 }}>
                {log.type === 'timer' ? 'Timer session' : log.description || 'Manual entry'}
              </Typography.Text>
              <Typography.Text strong style={{ fontSize: 12.5, whiteSpace: 'nowrap' }}>
                {log.minutes ? formatMinutes(log.minutes) : '—'}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                {formatRelativeTime(log.createdAt)}
              </Typography.Text>
            </Flex>
          ))
        )}
      </Flex>
    </Flex>
  );
}
