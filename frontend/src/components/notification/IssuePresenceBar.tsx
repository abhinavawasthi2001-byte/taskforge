'use client';

import { Flex, Typography } from 'antd';

import { AvatarGroup } from '@/components/ui/AvatarGroup';
import { Tooltip } from '@/components/ui/Tooltip';
import type { UserSummary } from '@/types/issue.types';
import { resolveAvatarSrc } from '@/utils/dicebearAvatar.util';

interface IssuePresenceBarProps {
  /** Live viewer ids from `useIssueRealtime` (presence pings) — the current user is excluded upstream by the server relay. */
  viewerIds: string[];
  /** Live typing ids from `useIssueRealtime`. */
  typingUserIds: string[];
  /** Name/avatar resolution source — the project members the page already loads for @mention autocomplete. */
  members: UserSummary[];
}

function resolveNames(ids: string[], members: UserSummary[]): string[] {
  return ids.map((id) => {
    const member = members.find((candidate) => candidate.id === id);
    return member ? `${member.firstName} ${member.lastName}` : 'Someone';
  });
}

/**
 * "Who's here" for an issue: an avatar stack of everyone currently
 * viewing (Phase 5 collected these ids but never rendered them) plus a
 * NAMED typing indicator replacing the old generic "Someone is typing…".
 * Ids resolve against the project-member list the page already has — no
 * extra fetch, and a viewer not in that list (rare: membership changed
 * mid-session) degrades to "Someone".
 */
export function IssuePresenceBar({ viewerIds, typingUserIds, members }: IssuePresenceBarProps) {
  if (viewerIds.length === 0 && typingUserIds.length === 0) return null;

  const typingNames = resolveNames(typingUserIds, members);
  const viewers = viewerIds
    .map((id) => members.find((candidate) => candidate.id === id))
    .filter((member): member is UserSummary => member !== undefined);

  return (
    <Flex align="center" gap={10} style={{ marginTop: 8 }}>
      {viewers.length > 0 && (
        <Tooltip title={`Viewing now: ${resolveNames(viewerIds, members).join(', ')}`}>
          <span>
            <AvatarGroup
              size={22}
              max={5}
              items={viewers.map((member) => {
                const avatar = resolveAvatarSrc(
                  member.avatarUrl,
                  `${member.firstName} ${member.lastName}`,
                  'initials',
                );
                return {
                  key: member.id,
                  tooltip: `${member.firstName} ${member.lastName}`,
                  avatar: { src: avatar.src },
                };
              })}
            />
          </span>
        </Tooltip>
      )}
      {typingNames.length > 0 && (
        <Typography.Text
          style={{ fontSize: 12, color: 'var(--tf-color-text-tertiary)', fontStyle: 'italic' }}
        >
          {typingNames.length === 1
            ? `${typingNames[0]} is typing…`
            : `${typingNames.slice(0, 2).join(' and ')}${typingNames.length > 2 ? ` and ${typingNames.length - 2} more` : ''} are typing…`}
        </Typography.Text>
      )}
    </Flex>
  );
}
