'use client';

import { Flex, Typography } from 'antd';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Tooltip } from '@/components/ui/Tooltip';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { useNotifications } from '@/contexts/NotificationContext';
import { useWorkspaceContext } from '@/contexts/WorkspaceContext';
import { notificationApi } from '@/services/notification.service';
import {
  DIGEST_FREQUENCIES,
  NOTIFICATION_MODES,
  type DigestFrequency,
  type NotificationMode,
  type NotificationPreference,
} from '@/types/notification.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const MODE_LABELS: Record<NotificationMode, string> = {
  all: 'Everything',
  mentions_only: 'Mentions only',
  assigned_only: 'Assigned & mentions',
  disabled: 'Nothing',
};

const DIGEST_LABELS: Record<DigestFrequency, string> = {
  none: 'No digest',
  daily: 'Daily digest',
  weekly: 'Weekly digest',
};

interface PreferenceEditorProps {
  scopeLabel: string;
  preference: NotificationPreference | null;
  onSave: (
    changes: Partial<Pick<NotificationPreference, 'mode' | 'channels' | 'digest'>>,
  ) => Promise<void>;
  onReset?: () => Promise<void>;
}

/** One scope's controls — mode, per-channel switches, digest. `preference: null` renders the built-in default (everything on). */
function PreferenceEditor({ scopeLabel, preference, onSave, onReset }: PreferenceEditorProps) {
  const mode = preference?.mode ?? 'all';
  const channels = preference?.channels ?? { inApp: true, email: true, push: true };
  const digest = preference?.digest ?? 'none';

  return (
    <DashboardCard title={scopeLabel}>
      <Flex vertical gap={16}>
        <Flex vertical gap={6}>
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
            Notify me about
          </Typography.Text>
          <Segmented<NotificationMode>
            value={mode}
            onChange={(value) => void onSave({ mode: value })}
            options={NOTIFICATION_MODES.map((value) => ({ value, label: MODE_LABELS[value] }))}
          />
        </Flex>

        <Flex vertical gap={10}>
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
            Channels
          </Typography.Text>
          <Flex align="center" justify="space-between">
            <Typography.Text style={{ fontSize: 13.5 }}>In-app</Typography.Text>
            <Switch
              checked={channels.inApp}
              onChange={(checked) => void onSave({ channels: { ...channels, inApp: checked } })}
            />
          </Flex>
          <Flex align="center" justify="space-between">
            <Typography.Text style={{ fontSize: 13.5 }}>Email</Typography.Text>
            <Switch
              checked={channels.email}
              onChange={(checked) => void onSave({ channels: { ...channels, email: checked } })}
            />
          </Flex>
          <Flex align="center" justify="space-between">
            <Typography.Text style={{ fontSize: 13.5 }}>Browser push</Typography.Text>
            <Switch
              checked={channels.push}
              onChange={(checked) => void onSave({ channels: { ...channels, push: checked } })}
            />
          </Flex>
        </Flex>

        <Flex align="center" justify="space-between">
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
            Email digest
          </Typography.Text>
          <Select
            style={{ width: 180 }}
            value={digest}
            onChange={(value: DigestFrequency) => void onSave({ digest: value })}
            options={DIGEST_FREQUENCIES.map((value) => ({ value, label: DIGEST_LABELS[value] }))}
          />
        </Flex>

        {onReset && preference && (
          <Flex justify="flex-end">
            <Button size="small" onClick={() => void onReset()}>
              Reset to default
            </Button>
          </Flex>
        )}
      </Flex>
    </DashboardCard>
  );
}

/**
 * Notification Settings — the global preference plus per-workspace
 * overrides (most-specific-wins at dispatch time; per-project overrides
 * ride the same endpoint and can be added from a project's own settings
 * later). Saving upserts the scope's row; "Reset to default" deletes it,
 * falling back to the next-less-specific scope.
 */
export default function NotificationSettingsPage() {
  const { workspaces } = useWorkspaceContext();
  const { browserPermission, requestBrowserPermission } = useNotifications();
  const [preferences, setPreferences] = useState<NotificationPreference[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [overrideWorkspaceId, setOverrideWorkspaceId] = useState<string | undefined>(undefined);

  const load = () => {
    notificationApi
      .listPreferences()
      .then(setPreferences)
      .catch((error) => messageHelper.error(getErrorMessage(error)))
      .finally(() => setIsLoading(false));
  };

  useEffect(load, []);

  const globalPreference =
    preferences.find((row) => row.workspaceId === null && row.projectId === null) ?? null;
  const workspaceOverrides = preferences.filter(
    (row) => row.workspaceId !== null && row.projectId === null,
  );

  const save = async (
    scope: { workspaceId?: string | null; projectId?: string | null },
    changes: Partial<Pick<NotificationPreference, 'mode' | 'channels' | 'digest'>>,
  ) => {
    try {
      await notificationApi.updatePreference({ ...scope, ...changes });
      load();
      messageHelper.success('Preference saved');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  const reset = async (preferenceId: string) => {
    try {
      await notificationApi.removePreference(preferenceId);
      load();
      messageHelper.success('Preference reset');
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  const overrideCandidates = workspaces.filter(
    (workspace) => !workspaceOverrides.some((row) => row.workspaceId === workspace.id),
  );

  return (
    <div>
      <PageHeader
        title="Notification Settings"
        subtitle="What reaches you, and where — per workspace when the default doesn't fit"
        extra={
          browserPermission === 'default' ? (
            <Button onClick={() => void requestBrowserPermission()}>
              Enable browser notifications
            </Button>
          ) : browserPermission === 'denied' ? (
            <Tooltip title="Browser notifications are blocked — allow them in your browser's site settings.">
              <Button disabled>Browser notifications blocked</Button>
            </Tooltip>
          ) : undefined
        }
      />

      {isLoading ? (
        <ListRowsSkeleton rows={6} />
      ) : (
        <Flex vertical gap={16} style={{ maxWidth: 640 }}>
          <PreferenceEditor
            scopeLabel="Default (all workspaces)"
            preference={globalPreference}
            onSave={(changes) => save({ workspaceId: null, projectId: null }, changes)}
            onReset={globalPreference ? () => reset(globalPreference.id) : undefined}
          />

          {workspaceOverrides.map((preference) => {
            const workspace = workspaces.find((entry) => entry.id === preference.workspaceId);
            return (
              <Flex key={preference.id} vertical gap={0}>
                <PreferenceEditor
                  scopeLabel={workspace?.name ?? 'Workspace override'}
                  preference={preference}
                  onSave={(changes) =>
                    save({ workspaceId: preference.workspaceId, projectId: null }, changes)
                  }
                  onReset={() => reset(preference.id)}
                />
              </Flex>
            );
          })}

          {overrideCandidates.length > 0 && (
            <DashboardCard title="Add a workspace override">
              <Flex gap={8}>
                <Select
                  style={{ flex: 1 }}
                  placeholder="Choose a workspace"
                  value={overrideWorkspaceId}
                  onChange={(value: string) => setOverrideWorkspaceId(value)}
                  options={overrideCandidates.map((workspace) => ({
                    value: workspace.id,
                    label: workspace.name,
                  }))}
                />
                <Button
                  type="primary"
                  disabled={!overrideWorkspaceId}
                  onClick={() => {
                    if (!overrideWorkspaceId) return;
                    void save({ workspaceId: overrideWorkspaceId, projectId: null }, { mode: 'all' });
                    setOverrideWorkspaceId(undefined);
                  }}
                >
                  Add override
                </Button>
              </Flex>
            </DashboardCard>
          )}
        </Flex>
      )}
    </div>
  );
}
