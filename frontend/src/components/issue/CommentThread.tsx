'use client';

import { Flex, Typography } from 'antd';
import { CornerDownRight, Pencil, Pin, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { messageHelper } from '@/components/ui/messageHelper';
import { Popconfirm } from '@/components/ui/Popconfirm';
import { Tooltip } from '@/components/ui/Tooltip';
import { EmojiPicker } from '@/components/richtext/EmojiPicker';
import { RichTextContent } from '@/components/richtext/RichTextContent';
import { RichTextEditor } from '@/components/richtext/RichTextEditor';
import { UserAvatar } from '@/components/issue/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { useIssueComments } from '@/hooks/useIssueComments';
import { issueApi } from '@/services/issue.service';
import type { IssueComment, RichTextDoc, UserSummary } from '@/types/issue.types';
import { extractMentionIds } from '@/utils/extractMentionIds.util';
import { formatRelativeTime } from '@/utils/formatRelativeTime.util';
import { resolveFileUrl } from '@/utils/resolveFileUrl.util';

interface CommentComposerProps {
  issueId: string;
  parentCommentId?: string;
  mentionCandidates: UserSummary[];
  onDone: () => void;
  onTypingChange?: (isTyping: boolean) => void;
  autoFocus?: boolean;
}

function CommentComposer({
  issueId,
  parentCommentId,
  mentionCandidates,
  onDone,
  onTypingChange,
  autoFocus,
}: CommentComposerProps) {
  const [body, setBody] = useState<RichTextDoc | null>(null);
  const [bodyText, setBodyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!body || !bodyText.trim() || submitting) return;
    setSubmitting(true);
    try {
      // Phase 9: mention ids come from the doc's OWN mention nodes (the
      // editor stores the real user id on each), not plaintext name
      // matching — the backend re-extracts from the doc authoritatively.
      const mentionedUserIds = extractMentionIds(body);
      await issueApi.createComment(issueId, { body, bodyText, parentCommentId, mentionedUserIds });
      setBody(null);
      setBodyText('');
      onDone();
    } catch {
      messageHelper.error('Could not add comment');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex vertical gap={8}>
      <RichTextEditor
        compact
        value={body}
        onChange={(doc, text) => {
          setBody(doc);
          setBodyText(text);
        }}
        mentionCandidates={mentionCandidates}
        placeholder={parentCommentId ? 'Write a reply…' : 'Add a comment… (@mention teammates)'}
        onSubmitShortcut={submit}
        onTypingChange={onTypingChange}
        onUploadImage={async (file) => {
          const attachment = await issueApi.uploadAttachment(issueId, file);
          return resolveFileUrl(attachment.fileUrl);
        }}
        minHeight={70}
        autoFocus={autoFocus}
      />
      <Flex justify="flex-end">
        <Button
          type="primary"
          size="small"
          loading={submitting}
          onClick={submit}
          disabled={!bodyText.trim()}
        >
          {parentCommentId ? 'Reply' : 'Comment'}
        </Button>
      </Flex>
    </Flex>
  );
}

interface CommentItemProps {
  comment: IssueComment;
  currentUserId: string;
  mentionCandidates: UserSummary[];
  onChanged: () => void;
  onTypingChange?: (isTyping: boolean) => void;
  isReply?: boolean;
}

function CommentItem({
  comment,
  currentUserId,
  mentionCandidates,
  onChanged,
  onTypingChange,
  isReply,
}: CommentItemProps) {
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draftBody, setDraftBody] = useState<RichTextDoc | null>(null);
  const [draftText, setDraftText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const isAuthor = comment.author.id === currentUserId;

  const saveEdit = async () => {
    if (!draftBody || !draftText.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      await issueApi.updateComment(comment.id, { body: draftBody, bodyText: draftText });
      setEditing(false);
      onChanged();
    } catch {
      messageHelper.error('Could not save the edit');
    } finally {
      setSavingEdit(false);
    }
  };

  const toggleReact = async (emoji: string) => {
    await issueApi.reactToComment(comment.id, emoji);
    onChanged();
  };

  return (
    <Flex vertical gap={6} style={{ marginLeft: isReply ? 36 : 0 }}>
      <Flex gap={10} align="flex-start">
        <UserAvatar user={comment.author} size={30} />
        <Flex vertical gap={2} style={{ flex: 1, minWidth: 0 }}>
          <Flex align="center" gap={8}>
            <Typography.Text strong style={{ fontSize: 13 }}>
              {comment.author.firstName} {comment.author.lastName}
            </Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 11.5 }}>
              {formatRelativeTime(comment.createdAt)}
              {comment.isEdited && ' (edited)'}
            </Typography.Text>
            {comment.isPinned && <Pin size={12} color="var(--tf-color-primary)" />}
            {comment.isResolved && (
              <Typography.Text type="success" style={{ fontSize: 11 }}>
                Resolved
              </Typography.Text>
            )}
          </Flex>

          {editing ? (
            <Flex vertical gap={8}>
              <RichTextEditor
                compact
                value={draftBody}
                onChange={(doc, text) => {
                  setDraftBody(doc);
                  setDraftText(text);
                }}
                mentionCandidates={mentionCandidates}
                onSubmitShortcut={saveEdit}
                minHeight={70}
                autoFocus
              />
              <Flex gap={8} justify="flex-end">
                <Button size="small" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
                <Button
                  type="primary"
                  size="small"
                  loading={savingEdit}
                  disabled={!draftText.trim()}
                  onClick={saveEdit}
                >
                  Save
                </Button>
              </Flex>
            </Flex>
          ) : (
            <div
              style={{
                background: 'var(--tf-color-bg-subtle)',
                borderRadius: 8,
                padding: '8px 12px',
              }}
            >
              <RichTextContent doc={comment.body} emptyText="" />
            </div>
          )}

          {comment.reactions.length > 0 && (
            <Flex gap={4}>
              {comment.reactions.map((reaction) => (
                <button
                  key={reaction.emoji}
                  type="button"
                  onClick={() => toggleReact(reaction.emoji)}
                  style={{
                    border: '1px solid var(--tf-color-border)',
                    borderRadius: 999,
                    background: reaction.userIds.includes(currentUserId)
                      ? 'var(--tf-color-primary-soft)'
                      : 'transparent',
                    fontSize: 12,
                    padding: '1px 7px',
                    cursor: 'pointer',
                  }}
                >
                  {reaction.emoji} {reaction.userIds.length}
                </button>
              ))}
            </Flex>
          )}

          <Flex gap={4} align="center">
            <EmojiPicker onSelect={toggleReact} />
            {!isReply && (
              <Button
                type="text"
                size="small"
                icon={<CornerDownRight size={13} />}
                onClick={() => setReplying((value) => !value)}
              >
                Reply
              </Button>
            )}
            <Button
              type="text"
              size="small"
              onClick={async () => {
                await issueApi.updateComment(comment.id, { isPinned: !comment.isPinned });
                onChanged();
              }}
            >
              {comment.isPinned ? 'Unpin' : 'Pin'}
            </Button>
            <Button
              type="text"
              size="small"
              onClick={async () => {
                await issueApi.updateComment(comment.id, { isResolved: !comment.isResolved });
                onChanged();
              }}
            >
              {comment.isResolved ? 'Reopen' : 'Resolve'}
            </Button>
            {isAuthor && !editing && (
              <Tooltip title="Edit">
                <Button
                  type="text"
                  size="small"
                  icon={<Pencil size={13} />}
                  // Save stays disabled until the editor fires a real change
                  // (draftText starts empty) — a no-op "edit" can't overwrite
                  // the stored plaintext with a blank.
                  onClick={() => {
                    setDraftBody(comment.body);
                    setDraftText('');
                    setEditing(true);
                  }}
                />
              </Tooltip>
            )}
            {isAuthor && (
              <Popconfirm
                title="Delete this comment?"
                onConfirm={async () => {
                  await issueApi.deleteComment(comment.id);
                  onChanged();
                }}
              >
                <Tooltip title="Delete">
                  <Button type="text" size="small" icon={<Trash2 size={13} />} />
                </Tooltip>
              </Popconfirm>
            )}
          </Flex>

          {replying && (
            <div style={{ marginTop: 6 }}>
              <CommentComposer
                issueId={comment.issueId}
                parentCommentId={comment.id}
                mentionCandidates={mentionCandidates}
                onDone={() => {
                  setReplying(false);
                  onChanged();
                }}
                onTypingChange={onTypingChange}
                autoFocus
              />
            </div>
          )}
        </Flex>
      </Flex>
    </Flex>
  );
}

interface CommentThreadProps {
  issueId: string;
  mentionCandidates: UserSummary[];
  onTypingChange?: (isTyping: boolean) => void;
}

/** Nested one level deep by convention (`parentCommentId`) — matches `IssueComment`'s own doc comment. */
export function CommentThread({ issueId, mentionCandidates, onTypingChange }: CommentThreadProps) {
  const { user } = useAuth();
  const { data, refetch } = useIssueComments(issueId);
  const comments = data?.items ?? [];
  const topLevel = comments.filter((comment) => !comment.parentCommentId);
  const repliesByParent = new Map<string, IssueComment[]>();
  comments
    .filter((comment) => comment.parentCommentId)
    .forEach((comment) => {
      const list = repliesByParent.get(comment.parentCommentId!) ?? [];
      list.push(comment);
      repliesByParent.set(comment.parentCommentId!, list);
    });

  if (!user) return null;

  return (
    <Flex vertical gap={20}>
      <CommentComposer
        issueId={issueId}
        mentionCandidates={mentionCandidates}
        onDone={() => refetch()}
        onTypingChange={onTypingChange}
      />

      {topLevel.length === 0 ? (
        <EmptyState description="No comments yet" />
      ) : (
        <Flex vertical gap={16}>
          {[...topLevel]
            .sort((a, b) => Number(b.isPinned) - Number(a.isPinned))
            .map((comment) => (
              <Flex vertical gap={12} key={comment.id}>
                <CommentItem
                  comment={comment}
                  currentUserId={user.id}
                  mentionCandidates={mentionCandidates}
                  onChanged={() => refetch()}
                  onTypingChange={onTypingChange}
                />
                {(repliesByParent.get(comment.id) ?? []).map((reply) => (
                  <CommentItem
                    key={reply.id}
                    comment={reply}
                    currentUserId={user.id}
                    mentionCandidates={mentionCandidates}
                    onChanged={() => refetch()}
                    onTypingChange={onTypingChange}
                    isReply
                  />
                ))}
              </Flex>
            ))}
        </Flex>
      )}
    </Flex>
  );
}
