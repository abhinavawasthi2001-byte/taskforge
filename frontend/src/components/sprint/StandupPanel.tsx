'use client';

import { Flex, Typography } from 'antd';
import { Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';

import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { TextArea } from '@/components/ui/TextArea';
import { UserAvatar } from '@/components/issue/UserAvatar';
import type { SprintStandup, StandupSuggestion } from '@/types/sprint.types';

interface StandupFormValues {
  yesterday: string;
  today: string;
  blockers: string;
}

interface StandupPanelProps {
  standups: SprintStandup[];
  myStandup: SprintStandup | null;
  onSuggest: () => Promise<StandupSuggestion>;
  onSubmit: (values: StandupFormValues) => Promise<void>;
}

/** Today's entries feed + "my standup" form — the "Auto Generated Summary" is a REAL draft computed from the user's own recent issue activity, never fabricated. */
export function StandupPanel({ standups, myStandup, onSuggest, onSubmit }: StandupPanelProps) {
  const [values, setValues] = useState<StandupFormValues>({ yesterday: '', today: '', blockers: '' });
  const [submitting, setSubmitting] = useState(false);
  const [suggesting, setSuggesting] = useState(false);

  useEffect(() => {
    if (myStandup) {
      setValues({
        yesterday: myStandup.yesterday,
        today: myStandup.today,
        blockers: myStandup.blockers,
      });
    }
  }, [myStandup]);

  const handleSuggest = async () => {
    setSuggesting(true);
    try {
      const suggestion = await onSuggest();
      setValues((v) => ({
        ...v,
        yesterday: suggestion.yesterday || v.yesterday,
        today: suggestion.today || v.today,
      }));
    } finally {
      setSuggesting(false);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex vertical gap={16}>
      <DashboardCard
        title="My standup"
        extra={
          <Button
            type="text"
            size="small"
            icon={<Sparkles size={14} />}
            loading={suggesting}
            onClick={handleSuggest}
          >
            Suggest from my activity
          </Button>
        }
      >
        <Flex vertical gap={10}>
          <TextArea
            placeholder="Yesterday..."
            rows={2}
            value={values.yesterday}
            onChange={(e) => setValues((v) => ({ ...v, yesterday: e.target.value }))}
          />
          <TextArea
            placeholder="Today..."
            rows={2}
            value={values.today}
            onChange={(e) => setValues((v) => ({ ...v, today: e.target.value }))}
          />
          <TextArea
            placeholder="Blockers (if any)"
            rows={2}
            value={values.blockers}
            onChange={(e) => setValues((v) => ({ ...v, blockers: e.target.value }))}
          />
          <Button type="primary" loading={submitting} onClick={handleSubmit} style={{ alignSelf: 'flex-start' }}>
            Save standup
          </Button>
        </Flex>
      </DashboardCard>

      <DashboardCard title="Today's standups">
        {standups.length === 0 ? (
          <EmptyState description="No standups submitted yet" />
        ) : (
          <Flex vertical gap={14}>
            {standups.map((standup) => (
              <Flex key={standup.id} gap={10}>
                <UserAvatar user={standup.user} size={28} showTooltip={false} />
                <Flex vertical gap={2} style={{ flex: 1 }}>
                  <Typography.Text strong style={{ fontSize: 13 }}>
                    {standup.user.firstName} {standup.user.lastName}
                  </Typography.Text>
                  {standup.yesterday && (
                    <Typography.Text style={{ fontSize: 12.5 }}>
                      <Typography.Text type="secondary">Yesterday: </Typography.Text>
                      {standup.yesterday}
                    </Typography.Text>
                  )}
                  {standup.today && (
                    <Typography.Text style={{ fontSize: 12.5 }}>
                      <Typography.Text type="secondary">Today: </Typography.Text>
                      {standup.today}
                    </Typography.Text>
                  )}
                  {standup.blockers && (
                    <Typography.Text style={{ fontSize: 12.5, color: 'var(--tf-color-danger)' }}>
                      Blocker: {standup.blockers}
                    </Typography.Text>
                  )}
                </Flex>
              </Flex>
            ))}
          </Flex>
        )}
      </DashboardCard>
    </Flex>
  );
}
