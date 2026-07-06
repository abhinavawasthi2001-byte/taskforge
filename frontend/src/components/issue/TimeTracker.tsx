'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Space, Input, Modal, List, Typography, Divider, Flex, Tag, InputNumber } from 'antd';
import { Play, Pause, Square, Plus, History, Clock } from 'lucide-react';

import { issueApi } from '@/services/issue.service';
import { useIssueTimeLogs } from '@/hooks/useIssues';
import { Avatar } from '@/components/ui/Avatar';
import { messageHelper } from '@/components/ui/messageHelper';
import type { Issue } from '@/types/issue.types';

interface TimeTrackerProps {
  issue: Issue;
  currentUserId: string;
  editable?: boolean;
}

function formatTimeSpent(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0m';
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  let res = '';
  if (hours > 0) res += `${hours}h `;
  if (minutes > 0) res += `${minutes}m`;
  return res.trim() || '1m';
}

export function TimeTracker({ issue, currentUserId, editable = true }: TimeTrackerProps) {
  const queryClient = useQueryClient();
  const { data: logs = [], isLoading } = useIssueTimeLogs(issue.id);
  
  // Stopwatch states
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Manual log states
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [hours, setHours] = useState<number>(0);
  const [minutes, setMinutes] = useState<number>(0);
  const [logDescription, setLogDescription] = useState('');

  // Stop Timer Modal
  const [stopModalOpen, setStopModalOpen] = useState(false);
  const [stopDescription, setStopDescription] = useState('');

  // Check if timer is running for CURRENT user
  const hasActiveTimer = issue.activeTimerStartedAt && issue.activeTimerUserId === currentUserId;

  useEffect(() => {
    if (hasActiveTimer) {
      setIsTimerRunning(true);
      const start = new Date(issue.activeTimerStartedAt!).getTime();
      
      const tick = () => {
        const diffMs = Date.now() - start;
        setElapsedSeconds(Math.max(0, Math.round(diffMs / 1000)));
      };
      
      tick(); // Initial calculation
      timerRef.current = setInterval(tick, 1000);
    } else {
      setIsTimerRunning(false);
      setElapsedSeconds(0);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [hasActiveTimer, issue.activeTimerStartedAt]);

  // Mutations
  const startMutation = useMutation({
    mutationFn: () => issueApi.logTime(issue.id, { action: 'start' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', issue.id] });
      messageHelper.success('Stopwatch started');
    },
  });

  const pauseMutation = useMutation({
    mutationFn: () => issueApi.logTime(issue.id, { action: 'pause' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', issue.id] });
      queryClient.invalidateQueries({ queryKey: ['issue-timelogs', issue.id] });
      messageHelper.success('Stopwatch paused');
    },
  });

  const stopMutation = useMutation({
    mutationFn: (description: string) =>
      issueApi.logTime(issue.id, { action: 'stop', description }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', issue.id] });
      queryClient.invalidateQueries({ queryKey: ['issue-timelogs', issue.id] });
      setStopDescription('');
      setStopModalOpen(false);
      messageHelper.success('Stopwatch saved');
    },
  });

  const manualLogMutation = useMutation({
    mutationFn: (payload: { seconds: number; desc: string }) =>
      issueApi.logTime(issue.id, {
        action: 'log',
        timeSpentSeconds: payload.seconds,
        description: payload.desc,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue', issue.id] });
      queryClient.invalidateQueries({ queryKey: ['issue-timelogs', issue.id] });
      setManualModalOpen(false);
      setHours(0);
      setMinutes(0);
      setLogDescription('');
      messageHelper.success('Logged manual hours');
    },
  });

  const handleStart = () => {
    if (!editable) return;
    startMutation.mutate();
  };

  const handlePause = () => {
    if (!editable) return;
    pauseMutation.mutate();
  };

  const handleStop = () => {
    if (!editable) return;
    setStopModalOpen(true);
  };

  const handleConfirmStop = () => {
    stopMutation.mutate(stopDescription);
  };

  const handleConfirmManual = () => {
    const totalSeconds = hours * 3600 + minutes * 60;
    if (totalSeconds <= 0) {
      messageHelper.error('Time logged must be greater than 0');
      return;
    }
    manualLogMutation.mutate({ seconds: totalSeconds, desc: logDescription });
  };

  // Stopwatch formatted timer
  const formatTimer = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  };

  // Calculate sum of logged time
  const totalLoggedSeconds = logs.reduce((sum, item) => sum + item.timeSpentSeconds, 0);

  return (
    <div>
      <CardStyle>
        {/* Stopwatch block */}
        <Flex vertical gap={4} style={{ marginBottom: 12 }}>
          <Flex align="center" justify="space-between" wrap="wrap" gap={4}>
            <Space size={6}>
              <Clock size={14} style={{ color: 'var(--tf-text-secondary, #8c8c8c)' }} />
              <Typography.Text strong style={{ fontSize: 13 }}>Time Tracker</Typography.Text>
            </Space>
            <Tag color="blue" style={{ fontSize: 11, padding: '0 6px', margin: 0, borderRadius: 4 }}>
              Spent: {formatTimeSpent(totalLoggedSeconds)}
            </Tag>
          </Flex>
        </Flex>

        {isTimerRunning ? (
          <Flex vertical align="center" gap={8} style={{ padding: '8px 0' }}>
            <Typography.Text style={{ fontSize: 24, fontFamily: 'monospace', fontWeight: 600 }}>
              {formatTimer(elapsedSeconds)}
            </Typography.Text>
            <Space size={6}>
              <Button type="default" size="small" icon={<Pause size={12} />} onClick={handlePause} disabled={!editable}>
                Pause
              </Button>
              <Button type="primary" size="small" danger icon={<Square size={12} />} onClick={handleStop} disabled={!editable}>
                Stop & Log
              </Button>
            </Space>
          </Flex>
        ) : (
          <Flex vertical gap={6} style={{ padding: '4px 0', width: '100%' }}>
            {issue.activeTimerStartedAt ? (
              <Typography.Text type="secondary" italic style={{ fontSize: 11, textAlign: 'center', display: 'block' }}>
                Timer running for another member
              </Typography.Text>
            ) : (
              <Button type="default" size="small" block icon={<Play size={12} />} onClick={handleStart} disabled={!editable}>
                Start Stopwatch
              </Button>
            )}
            <Button
              type="link"
              size="small"
              block
              icon={<Plus size={12} />}
              onClick={() => setManualModalOpen(true)}
              disabled={!editable}
              style={{ fontSize: 12, height: 'auto', padding: '2px 0' }}
            >
              Log Hours Manually
            </Button>
          </Flex>
        )}
      </CardStyle>

      <Divider style={{ margin: '16px 0 8px 0' }} />

      {/* Logs history */}
      <Space style={{ marginBottom: 8 }}>
        <History size={14} style={{ color: 'var(--tf-text-secondary, #8c8c8c)' }} />
        <Typography.Text strong style={{ fontSize: 12 }}>
          Time Log History
        </Typography.Text>
      </Space>

      <List
        size="small"
        loading={isLoading}
        dataSource={logs}
        style={{ maxHeight: 200, overflowY: 'auto' }}
        renderItem={(item) => (
          <List.Item style={{ padding: '8px 0' }}>
            <Flex justify="space-between" align="center" style={{ width: '100%' }}>
              <Space>
                <Avatar src={item.user?.avatarUrl} size="small">
                  {item.user?.firstName?.[0] || '?'}
                </Avatar>
                <div>
                  <Typography.Text style={{ fontSize: 12, display: 'block', fontWeight: 500 }}>
                    {item.user ? `${item.user.firstName} ${item.user.lastName}` : 'System'}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                    {item.description || 'Logged hours'}
                  </Typography.Text>
                </div>
              </Space>
              <Flex vertical align="end">
                <Tag color="default" style={{ margin: 0, fontSize: 11 }}>
                  {formatTimeSpent(item.timeSpentSeconds)}
                </Tag>
                <Typography.Text type="secondary" style={{ fontSize: 10, marginTop: 2 }}>
                  {new Date(item.loggedAt).toLocaleDateString()}
                </Typography.Text>
              </Flex>
            </Flex>
          </List.Item>
        )}
      />

      {/* Stop Timer Description Modal */}
      <Modal
        title="Complete Time Log"
        open={stopModalOpen}
        onOk={handleConfirmStop}
        onCancel={() => setStopModalOpen(false)}
        okText="Log Time"
      >
        <Typography.Paragraph style={{ fontSize: 13 }}>
          Stopwatch tracked <b>{formatTimeSpent(elapsedSeconds)}</b>. Enter a short description of the work done:
        </Typography.Paragraph>
        <Input.TextArea
          rows={3}
          placeholder="I completed the alignment fixes on the sidebar buttons…"
          value={stopDescription}
          onChange={(e) => setStopDescription(e.target.value)}
        />
      </Modal>

      {/* Manual log Modal */}
      <Modal
        title="Log Time Manually"
        open={manualModalOpen}
        onOk={handleConfirmManual}
        onCancel={() => setManualModalOpen(false)}
        okText="Log Hours"
      >
        <Flex gap={12} style={{ marginBottom: 12, marginTop: 12 }}>
          <div>
            <Typography.Text style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Hours</Typography.Text>
            <InputNumber min={0} max={24} value={hours} onChange={(v) => setHours(v || 0)} style={{ width: 100 }} />
          </div>
          <div>
            <Typography.Text style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Minutes</Typography.Text>
            <InputNumber min={0} max={59} value={minutes} onChange={(v) => setMinutes(v || 0)} style={{ width: 100 }} />
          </div>
        </Flex>
        <Typography.Text style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Description</Typography.Text>
        <Input.TextArea
          rows={3}
          placeholder="Provide a summary of the activity log…"
          value={logDescription}
          onChange={(e) => setLogDescription(e.target.value)}
        />
      </Modal>
    </div>
  );
}

function CardStyle({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        border: '1px solid var(--tf-border-color, #e8e8e8)',
        borderRadius: 8,
        padding: 12,
        background: 'var(--tf-bg-component-dark, #fafafa)',
      }}
    >
      {children}
    </div>
  );
}
