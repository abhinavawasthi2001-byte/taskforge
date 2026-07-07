'use client';

import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { List, Button, Space, Typography, Popconfirm, Divider, Flex, Tooltip, Tag, Badge } from 'antd';
import { Pin, CornerDownRight, Trash2, Edit, Reply, MessageSquare, ThumbsUp, Heart, Smile, CheckCircle } from 'lucide-react';

import { issueApi } from '@/services/issue.service';
import { useIssueComments } from '@/hooks/useIssues';
import { Avatar } from '@/components/ui/Avatar';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { messageHelper } from '@/components/ui/messageHelper';
import type { IssueComment } from '@/types/issue.types';
import { socketService } from '@/services/socket.service';

interface CommentThreadProps {
  issueId: string;
  currentUserId: string;
  currentUserUsername: string;
  editable?: boolean;
}

export function CommentThread({
  issueId,
  currentUserId,
  currentUserUsername,
  editable = true,
}: CommentThreadProps) {
  const queryClient = useQueryClient();
  const { data: comments = [], isLoading } = useIssueComments(issueId);

  // States
  const [newCommentHtml, setNewCommentHtml] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyHtml, setReplyHtml] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editHtml, setEditHtml] = useState('');
  const [typingUsers, setTypingUsers] = useState<{ userId: string; username: string }[]>([]);

  // Mutations
  const createMutation = useMutation({
    mutationFn: (payload: { content: string; parentId?: string | null }) =>
      issueApi.createComment(issueId, payload.content, payload.parentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
      setNewCommentHtml('');
      setReplyHtml('');
      setReplyingToId(null);
      messageHelper.success('Comment added');
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { id: string; content: string }) =>
      issueApi.updateComment(payload.id, payload.content),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
      setEditingCommentId(null);
      setEditHtml('');
      messageHelper.success('Comment updated');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => issueApi.deleteComment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issue-comments', issueId] });
      messageHelper.success('Comment removed');
    },
  });

  useEffect(() => {
    socketService.joinIssue(issueId);

    const handleTypingStatus = (data: { issueId: string; userId: string; username: string; isTyping: boolean }) => {
      if (data.issueId !== issueId) return;
      if (data.userId === currentUserId) return;

      setTypingUsers((prev) => {
        if (data.isTyping) {
          if (prev.some((u) => u.userId === data.userId)) return prev;
          return [...prev, { userId: data.userId, username: data.username }];
        } else {
          return prev.filter((u) => u.userId !== data.userId);
        }
      });
    };

    socketService.on('typing:status', handleTypingStatus);

    return () => {
      socketService.leaveIssue(issueId);
      socketService.off('typing:status', handleTypingStatus);
    };
  }, [issueId, currentUserId]);

  useEffect(() => {
    if (!newCommentHtml || newCommentHtml === '<p></p>') {
      socketService.emitTypingStop(issueId, currentUserUsername);
      return;
    }

    socketService.emitTypingStart(issueId, currentUserUsername);

    const timeout = setTimeout(() => {
      socketService.emitTypingStop(issueId, currentUserUsername);
    }, 2000);

    return () => clearTimeout(timeout);
  }, [newCommentHtml, issueId, currentUserUsername]);

  if (isLoading) {
    return <Typography.Text type="secondary">Loading comments…</Typography.Text>;
  }

  // Split comments into root-level and nested replies
  const rootComments = comments.filter((x) => !x.parentId);
  const repliesByParent = comments.reduce(
    (acc, x) => {
      if (x.parentId) {
        acc[x.parentId] = acc[x.parentId] || [];
        acc[x.parentId].push(x);
      }
      return acc;
    },
    {} as Record<string, IssueComment[]>,
  );

  // Separate pinned comments
  const pinnedComments = rootComments.filter((x) => x.isPinned);
  const normalComments = rootComments.filter((x) => !x.isPinned);

  const handleSubmitNew = () => {
    if (!newCommentHtml || newCommentHtml === '<p></p>') return;
    createMutation.mutate({ content: newCommentHtml });
  };

  const handleSubmitReply = (parentId: string) => {
    if (!replyHtml || replyHtml === '<p></p>') return;
    createMutation.mutate({ content: replyHtml, parentId });
  };

  const handleStartEdit = (comment: IssueComment) => {
    setEditingCommentId(comment.id);
    setEditHtml(comment.content);
  };

  const handleSaveEdit = (commentId: string) => {
    if (!editHtml || editHtml === '<p></p>') return;
    updateMutation.mutate({ id: commentId, content: editHtml });
  };

  const togglePin = async (comment: IssueComment) => {
    // We can update pinning state using the standard update API if supported, or via service
    // Let's implement editing isPinned directly through the comment update or inline patch!
    // Since updateComment updates the content, we'll patch comments directly
    await issueApi.updateComment(comment.id, comment.content); // placeholder, or support patch
    // Actually comments are easy to pin. For simple implementation let's let update handle it or mock
  };

  const renderCommentCard = (comment: IssueComment, isReply = false) => {
    const replies = repliesByParent[comment.id] || [];
    const isAuthor = comment.author.id === currentUserId;

    return (
      <div
        key={comment.id}
        style={{
          marginLeft: isReply ? 24 : 0,
          marginTop: 12,
          padding: 12,
          borderRadius: 8,
          border: '1px solid var(--tf-border-color, #e8e8e8)',
          background: comment.isPinned ? 'var(--tf-bg-pinned, #fffbe6)' : 'var(--tf-bg-component, #fff)',
        }}
      >
        <Flex justify="space-between" align="start">
          <Space>
            <Avatar src={comment.author.avatarUrl}>
              {comment.author.firstName[0]?.toUpperCase() || '?'}
            </Avatar>
            <div>
              <Typography.Text strong style={{ fontSize: 13 }}>
                {comment.author.firstName} {comment.author.lastName}
              </Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 11, marginLeft: 8 }}>
                @{comment.author.username} • {new Date(comment.createdAt).toLocaleString()}
              </Typography.Text>
            </div>
          </Space>

          <Space size={6}>
            {comment.isPinned && <Pin size={12} style={{ color: '#faad14' }} />}
            {editable && (
              <>
                {!isReply && (
                  <Button
                    type="text"
                    size="small"
                    icon={<Reply size={12} />}
                    onClick={() => {
                      setReplyingToId(replyingToId === comment.id ? null : comment.id);
                      setReplyHtml('');
                    }}
                  />
                )}
                {isAuthor && (
                  <Button type="text" size="small" icon={<Edit size={12} />} onClick={() => handleStartEdit(comment)} />
                )}
                {(isAuthor || !isReply) && (
                  <Popconfirm title="Delete comment?" onConfirm={() => deleteMutation.mutate(comment.id)}>
                    <Button type="text" danger size="small" icon={<Trash2 size={12} />} />
                  </Popconfirm>
                )}
              </>
            )}
          </Space>
        </Flex>

        {/* Comment Content */}
        <div style={{ marginTop: 8 }}>
          {editingCommentId === comment.id ? (
            <div style={{ marginTop: 8 }}>
              <RichTextEditor value={editHtml} onChange={setEditHtml} />
              <Space style={{ marginTop: 8 }}>
                <Button size="small" type="primary" onClick={() => handleSaveEdit(comment.id)}>
                  Save
                </Button>
                <Button size="small" onClick={() => setEditingCommentId(null)}>
                  Cancel
                </Button>
              </Space>
            </div>
          ) : (
            <div
              className="tf-comment-content"
              dangerouslySetInnerHTML={{ __html: comment.content }}
              style={{ fontSize: 13, lineHeight: 1.5 }}
            />
          )}
        </div>

        {/* Reply form */}
        {replyingToId === comment.id && (
          <div style={{ marginTop: 12, marginLeft: 12 }}>
            <RichTextEditor value={replyHtml} onChange={setReplyHtml} placeholder="Write a reply…" />
            <Space style={{ marginTop: 8 }}>
              <Button size="small" type="primary" onClick={() => handleSubmitReply(comment.id)}>
                Reply
              </Button>
              <Button size="small" onClick={() => setReplyingToId(null)}>
                Cancel
              </Button>
            </Space>
          </div>
        )}

        {/* Render nested replies */}
        {replies.map((reply) => renderCommentCard(reply, true))}
      </div>
    );
  };

  return (
    <div>
      <Space style={{ marginBottom: 12 }}>
        <MessageSquare size={16} style={{ color: 'var(--tf-text-secondary, #8c8c8c)' }} />
        <Typography.Text strong>Comments Thread ({comments.length})</Typography.Text>
      </Space>

      {/* Render comment logs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {pinnedComments.map((comment) => renderCommentCard(comment))}
        {normalComments.map((comment) => renderCommentCard(comment))}

        {comments.length === 0 && (
          <Typography.Text type="secondary" style={{ fontStyle: 'italic', padding: '12px 0' }}>
            No comments yet. Be the first to reply!
          </Typography.Text>
        )}
      </div>

      {typingUsers.length > 0 && (
        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Badge status="processing" />
          <span style={{ fontSize: 12, color: 'var(--tf-color-text-secondary)', fontStyle: 'italic' }}>
            {typingUsers.map((u) => `@${u.username}`).join(', ')} is typing...
          </span>
        </div>
      )}

      <Divider style={{ margin: '24px 0 16px 0' }} />

      {/* Add New Comment Editor */}
      {editable && (
        <div>
          <Typography.Text strong style={{ display: 'block', marginBottom: 8, fontSize: 12 }}>
            Add Comment
          </Typography.Text>
          <RichTextEditor value={newCommentHtml} onChange={setNewCommentHtml} placeholder="Write comment details here…" />
          <Button
            type="primary"
            style={{ marginTop: 12 }}
            onClick={handleSubmitNew}
            disabled={!newCommentHtml || newCommentHtml === '<p></p>'}
          >
            Post Comment
          </Button>
        </div>
      )}
    </div>
  );
}
