'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, Button, Form, Input, Space, Row, Col, Avatar, Badge, message, Tooltip, Switch, Empty } from 'antd';
import { ArrowLeft, Plus, MessageSquare, ThumbsUp, Send, User } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { sprintApi } from '@/services/sprint.service';
import type { RetroCategory } from '@/types/sprint.types';

export default function RetrospectivePage() {
  const { id: workspaceId, projectId, sprintId } = useParams<{ id: string; projectId: string; sprintId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeCommentsCardId, setActiveCommentsCardId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [newCardTexts, setNewCardTexts] = useState<Record<string, string>>({
    went_well: '',
    needs_improvement: '',
    action_items: '',
  });
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Fetch retro items
  const { data: items, isLoading, refetch } = useQuery({
    queryKey: ['sprint-retro', sprintId],
    queryFn: () => sprintApi.listRetroItems(sprintId),
    enabled: !!sprintId,
  });

  const categories: { key: RetroCategory; title: string; color: string }[] = [
    { key: 'went_well', title: 'What Went Well', color: '#10b981' },
    { key: 'needs_improvement', title: 'Needs Improvement', color: '#ef4444' },
    { key: 'action_items', title: 'Action Items', color: '#3b82f6' },
  ];

  // Add retro card mutation
  const addCardMutation = useMutation({
    mutationFn: (payload: { category: string; content: string }) =>
      sprintApi.createRetroItem(sprintId, {
        projectId,
        category: payload.category,
        content: payload.content,
        isAnonymous,
      }),
    onSuccess: () => {
      message.success('Card posted');
      queryClient.invalidateQueries({ queryKey: ['sprint-retro', sprintId] });
    },
  });

  // Toggle vote mutation
  const voteMutation = useMutation({
    mutationFn: sprintApi.toggleVoteRetroItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sprint-retro', sprintId] });
    },
  });

  // Post comment mutation
  const commentMutation = useMutation({
    mutationFn: (payload: { itemId: string; content: string }) =>
      sprintApi.addRetroComment(payload.itemId, payload.content),
    onSuccess: () => {
      message.success('Comment added');
      setCommentText('');
      queryClient.invalidateQueries({ queryKey: ['sprint-retro', sprintId] });
    },
  });

  const handleAddCard = (category: RetroCategory) => {
    const text = newCardTexts[category]?.trim();
    if (!text) return;
    addCardMutation.mutate({ category, content: text });
    setNewCardTexts((prev) => ({ ...prev, [category]: '' }));
  };

  const handleAddComment = (itemId: string) => {
    if (!commentText.trim()) return;
    commentMutation.mutate({ itemId, content: commentText });
  };

  if (isLoading) return <Loader />;

  return (
    <div>
      <PageHeader
        title="Sprint Retrospective"
        subtitle="Reflect on the sprint cycle: what went well, what could be improved, and lock in action items."
        breadcrumb={{
          items: [
            { title: 'Sprints', href: `/workspaces/${workspaceId}/projects/${projectId}/sprints` },
            { title: 'Sprint detail', href: `/workspaces/${workspaceId}/projects/${projectId}/sprints/${sprintId}` },
            { title: 'Retrospective' },
          ],
        }}
        extra={
          <Space>
            <Button
              icon={<ArrowLeft size={14} />}
              onClick={() => router.push(`/workspaces/[id]/projects/[projectId]/sprints/${sprintId}`)}
            >
              Back to Sprint
            </Button>
            <Space>
              <span>Post Anonymously</span>
              <Switch checked={isAnonymous} onChange={setIsAnonymous} size="small" />
            </Space>
          </Space>
        }
      />

      <div style={{ padding: '0 24px 24px 24px' }}>
        <Row gutter={16}>
          {categories.map((cat) => {
            const catItems = items?.filter((i) => i.category === cat.key) ?? [];
            return (
              <Col span={8} key={cat.key}>
                <Card
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ color: cat.color, fontWeight: 700 }}>{cat.title}</span>
                      <Badge count={catItems.length} style={{ backgroundColor: cat.color }} />
                    </div>
                  }
                  style={{ background: 'var(--tf-color-bg-page)', border: `1px solid ${cat.color}33` }}
                >
                  {/* Inline creation form */}
                  <div style={{ marginBottom: 16 }}>
                    <Input.TextArea
                      rows={2}
                      value={newCardTexts[cat.key]}
                      onChange={(e) =>
                        setNewCardTexts((prev) => ({ ...prev, [cat.key]: e.target.value }))
                      }
                      placeholder={`Add to ${cat.title.toLowerCase()}…`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleAddCard(cat.key);
                        }
                      }}
                      style={{ marginBottom: 8 }}
                    />
                    <Button
                      type="primary"
                      size="small"
                      icon={<Plus size={12} />}
                      onClick={() => handleAddCard(cat.key)}
                      style={{ backgroundColor: cat.color, borderColor: cat.color }}
                    >
                      Post Card
                    </Button>
                  </div>

                  {catItems.length === 0 ? (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No posts in this category" />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {catItems.map((item) => {
                        const hasVoted = false; // Vote highlights client side
                        return (
                          <Card key={item.id ?? item._id} size="small" style={{ background: 'var(--tf-color-bg-surface)' }}>
                            <p style={{ margin: 0, fontSize: 13, color: 'var(--tf-color-text-primary)' }}>
                              {item.content}
                            </p>

                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginTop: 10,
                                paddingTop: 8,
                                borderTop: '1px solid var(--tf-color-border)',
                              }}
                            >
                              <Space>
                                {item.isAnonymous ? (
                                  <Tooltip title="Anonymous contributor">
                                    <Avatar size={20} icon={<User size={10} />} />
                                  </Tooltip>
                                ) : (
                                  <Tooltip title={`${item.userId?.firstName} ${item.userId?.lastName}`}>
                                    <Avatar size={20} src={item.userId?.avatarUrl}>
                                      {item.userId?.firstName?.[0] ?? 'U'}
                                    </Avatar>
                                  </Tooltip>
                                )}
                              </Space>

                              <Space>
                                <Button
                                  size="small"
                                  type="text"
                                  icon={<ThumbsUp size={12} />}
                                  onClick={() => voteMutation.mutate(item.id ?? item._id ?? '')}
                                >
                                  {item.votes?.length ?? 0}
                                </Button>
                                <Button
                                  size="small"
                                  type="text"
                                  icon={<MessageSquare size={12} />}
                                  onClick={() =>
                                    setActiveCommentsCardId(
                                      activeCommentsCardId === (item.id ?? item._id)
                                        ? null
                                        : (item.id ?? item._id ?? null),
                                    )
                                  }
                                >
                                  {item.comments?.length ?? 0}
                                </Button>
                              </Space>
                            </div>

                            {/* Comments sub-drawer */}
                            {activeCommentsCardId === (item.id ?? item._id) && (
                              <div
                                style={{
                                  marginTop: 8,
                                  background: 'var(--tf-color-bg-page)',
                                  padding: 8,
                                  borderRadius: 6,
                                }}
                              >
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 120, overflowY: 'auto' }}>
                                  {(item.comments ?? []).map((c, idx) => (
                                    <div key={idx} style={{ fontSize: 11 }}>
                                      <span style={{ fontWeight: 600 }}>{c.username}</span>: {c.content}
                                    </div>
                                  ))}
                                </div>
                                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                                  <Input
                                    size="small"
                                    value={commentText}
                                    onChange={(e) => setCommentText(e.target.value)}
                                    placeholder="Add comment…"
                                    onPressEnter={() => handleAddComment(item.id ?? item._id ?? '')}
                                  />
                                  <Button
                                    size="small"
                                    icon={<Send size={10} />}
                                    onClick={() => handleAddComment(item.id ?? item._id ?? '')}
                                  />
                                </div>
                              </div>
                            )}
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>
    </div>
  );
}
