'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { message, Space, Button, Modal, Form, Input, Select, Divider } from 'antd';
import { PageHeader } from '@/components/ui/PageHeader';
import { Loader } from '@/components/ui/Loader';
import { boardApi } from '@/services/board.service';
import { projectApi } from '@/services/project.service';
import { issueApi } from '@/services/issue.service';
import BoardHeader from '@/components/board/BoardHeader';
import BoardToolbar from '@/components/board/BoardToolbar';
import BoardStatsBar from '@/components/board/BoardStats';
import BoardFilters from '@/components/board/BoardFilters';
import KanbanBoard from '@/components/board/KanbanBoard';
import BacklogList from '@/components/board/BacklogList';
import ColumnSettingsModal from '@/components/board/ColumnSettingsModal';
import { groupIssuesBySwimlane, SwimlaneHeader } from '@/components/board/Swimlane';
import { IssueTable } from '@/components/issue/IssueTable';
import { IssueRow } from '@/components/issue/IssueRow';
import type {
  BoardColumnWithIssues,
  PopulatedIssue,
  BoardViewMode,
  SwimlanGroupBy,
  BoardFilterParams,
} from '@/types/board.types';

export default function BoardDetailPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{ id: string; projectId: string; boardId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState<BoardViewMode>('kanban');
  const [swimlaneBy, setSwimlaneBy] = useState<SwimlanGroupBy>('none');
  const [compact, setCompact] = useState(false);
  const [filters, setFilters] = useState<BoardFilterParams>({ search: '', swimlaneBy: 'none' });

  // Modals state
  const [isAddColumnOpen, setIsAddColumnOpen] = useState(false);
  const [editingColumn, setEditingColumn] = useState<BoardColumnWithIssues | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  // ── Queries ────────────────────────────────────────────────────────────────

  // 1. Fetch Board Meta
  const { data: board, isLoading: isBoardLoading, refetch: refetchBoard } = useQuery({
    queryKey: ['board', boardId],
    queryFn: () => boardApi.get(boardId),
    enabled: !!boardId,
  });

  // 2. Fetch Board Columns + Issues
  const { data: boardData, isLoading: isIssuesLoading, refetch: refetchIssues } = useQuery({
    queryKey: ['board-issues', boardId],
    queryFn: () => boardApi.getBoardWithIssues(boardId),
    enabled: !!boardId,
  });

  // 3. Fetch Board Dashboard Stats
  const { data: stats, isLoading: isStatsLoading, refetch: refetchStats } = useQuery({
    queryKey: ['board-stats', boardId],
    queryFn: () => boardApi.getDashboard(boardId),
    enabled: !!boardId,
  });

  // 4. Fetch Project Statuses (for column creation status mapping)
  const { data: projectStatuses } = useQuery({
    queryKey: ['project-statuses', projectId],
    queryFn: () => projectApi.listStatuses(projectId),
    enabled: !!projectId,
  });

  const columns = boardData?.columns ?? [];

  // Local columns state for optimistic UI updates in Kanban board drag
  const [localColumns, setLocalColumns] = useState<BoardColumnWithIssues[]>([]);

  useEffect(() => {
    if (boardData?.columns) {
      setLocalColumns(boardData.columns);
    }
  }, [boardData]);

  // ── Client-side Filter Logic ───────────────────────────────────────────────

  const filteredColumns = useMemo(() => {
    return localColumns.map((col) => {
      const filtered = col.issues.filter((item) => {
        const issue = item.issue;
        // Search
        if (filters.search && !issue.title.toLowerCase().includes(filters.search.toLowerCase()) && !issue.key.toLowerCase().includes(filters.search.toLowerCase())) {
          return false;
        }
        // Assignees
        if (filters.assigneeIds?.length && (!issue.assigneeId || !filters.assigneeIds.includes((issue.assigneeId as any)._id ?? (issue.assigneeId as any).id))) {
          return false;
        }
        // Priorities
        if (filters.priorityIds?.length && (!issue.priorityId || !filters.priorityIds.includes((issue.priorityId as any)._id ?? (issue.priorityId as any).id))) {
          return false;
        }
        // Labels
        if (filters.labelIds?.length) {
          const issueLabelIds = issue.labels?.map((l) => l._id ?? (l as any).id) ?? [];
          if (!issueLabelIds.some((id) => filters.labelIds?.includes(id))) {
            return false;
          }
        }
        return true;
      });
      return {
        ...col,
        issues: filtered,
      };
    });
  }, [localColumns, filters]);

  // ── Swimlane partitioning ──────────────────────────────────────────────────

  const swimlanes = useMemo(() => {
    return groupIssuesBySwimlane(filteredColumns, swimlaneBy);
  }, [filteredColumns, swimlaneBy]);

  const [expandedSwimlanes, setExpandedSwimlanes] = useState<Record<string, boolean>>({});

  const toggleSwimlane = (id: string) => {
    setExpandedSwimlanes((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // ── Flattened issues for list/table view ────────────────────────────────────

  const allFilteredIssues = useMemo(() => {
    const list: PopulatedIssue[] = [];
    filteredColumns.forEach((col) => {
      col.issues.forEach((item) => {
        list.push(item.issue);
      });
    });
    return list;
  }, [filteredColumns]);

  // ── Mutations ──────────────────────────────────────────────────────────────

  // 1. Column mutations
  const createColumnMutation = useMutation({
    mutationFn: (values: any) => boardApi.createColumn(boardId, values),
    onSuccess: () => {
      message.success('Column created');
      setIsAddColumnOpen(false);
      queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
      queryClient.invalidateQueries({ queryKey: ['board-stats', boardId] });
    },
    onError: () => message.error('Failed to create column'),
  });

  const updateColumnMutation = useMutation({
    mutationFn: (payload: { id: string; values: any }) =>
      boardApi.updateColumn(payload.id, payload.values),
    onSuccess: () => {
      message.success('Column updated');
      setEditingColumn(null);
      queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
    },
    onError: () => message.error('Failed to update column'),
  });

  const deleteColumnMutation = useMutation({
    mutationFn: boardApi.deleteColumn,
    onSuccess: () => {
      message.success('Column deleted');
      queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
      queryClient.invalidateQueries({ queryKey: ['board-stats', boardId] });
    },
    onError: () => message.error('Failed to delete column'),
  });

  const archiveColumnMutation = useMutation({
    mutationFn: boardApi.archiveColumn,
    onSuccess: () => {
      message.success('Column archived');
      queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
    },
    onError: () => message.error('Failed to archive column'),
  });

  // 2. Issue quick create mutation
  const quickCreateMutation = useMutation({
    mutationFn: (payload: { title: string; statusId: string; columnId: string }) =>
      issueApi.create({
        projectId: projectId as any,
        workspaceId: workspaceId as any,
        title: payload.title,
        statusId: payload.statusId as any,
        issueType: 'task',
      }),
    onSuccess: async (newIssue, payload) => {
      // Place newly created issue onto board position
      await boardApi.moveBacklogIssueToBoard(boardId, {
        issueId: newIssue.id ?? (newIssue as any)._id,
        targetColumnId: payload.columnId,
      });
      message.success('Issue created');
      queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
      queryClient.invalidateQueries({ queryKey: ['board-stats', boardId] });
    },
    onError: () => message.error('Failed to create issue'),
  });

  // 3. Board header mutation handlers
  const favoriteMutation = useMutation({
    mutationFn: boardApi.favorite,
    onSuccess: () => refetchBoard(),
  });

  const pinMutation = useMutation({
    mutationFn: boardApi.pin,
    onSuccess: () => refetchBoard(),
  });

  const archiveBoardMutation = useMutation({
    mutationFn: boardApi.archive,
    onSuccess: () => {
      message.success('Board archived');
      router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards`);
    },
  });

  const deleteBoardMutation = useMutation({
    mutationFn: boardApi.delete,
    onSuccess: () => {
      message.success('Board deleted');
      router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards`);
    },
  });

  const duplicateBoardMutation = useMutation({
    mutationFn: (payload: { boardId: string; name: string }) =>
      boardApi.duplicate(payload.boardId, payload.name),
    onSuccess: (newB) => {
      message.success('Board duplicated');
      router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards/${newB.id}`);
    },
  });

  // ── Backlog specific actions ───────────────────────────────────────────────
  const { data: backlogData, isLoading: isBacklogLoading, refetch: refetchBacklog } = useQuery({
    queryKey: ['board-backlog', boardId],
    queryFn: () => boardApi.getBacklog(boardId),
    enabled: viewMode === 'backlog',
  });

  const moveBacklogMutation = useMutation({
    mutationFn: (payload: { issueId: string; targetColumnId: string }) =>
      boardApi.moveBacklogIssueToBoard(boardId, payload),
    onSuccess: () => {
      message.success('Issue moved to board');
      queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
      queryClient.invalidateQueries({ queryKey: ['board-stats', boardId] });
      refetchBacklog();
    },
    onError: () => message.error('Failed to move issue to board'),
  });

  const [addColumnForm] = Form.useForm();

  const handleAddColumn = async () => {
    const values = await addColumnForm.validateFields();
    createColumnMutation.mutate(values);
    addColumnForm.resetFields();
  };

  const handleSaveColumnSettings = (columnId: string, values: any) => {
    updateColumnMutation.mutate({ id: columnId, values });
  };

  const handleIssueClick = (issue: PopulatedIssue) => {
    // Navigate to issue page or open drawer if integrated.
    // For now we open full issue path.
    router.push(`/workspaces/${workspaceId}/projects/${projectId}/issues#issue-${issue._id}`);
  };

  const handleIssueContextMenuAction = (issue: PopulatedIssue, action: string) => {
    if (action === 'delete') {
      if (confirm('Are you sure you want to delete this issue?')) {
        issueApi.delete(issue._id).then(() => {
          message.success('Issue deleted');
          queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
          queryClient.invalidateQueries({ queryKey: ['board-stats', boardId] });
        });
      }
    } else if (action === 'archive') {
      issueApi.archive(issue._id).then(() => {
        message.success('Issue archived');
        queryClient.invalidateQueries({ queryKey: ['board-issues', boardId] });
      });
    } else if (action === 'copy-link') {
      navigator.clipboard.writeText(`${window.location.origin}/workspaces/${workspaceId}/projects/${projectId}/issues#issue-${issue._id}`);
      message.success('Link copied to clipboard');
    }
  };

  const handleRefresh = () => {
    refetchBoard();
    refetchIssues();
    refetchStats();
    if (viewMode === 'backlog') refetchBacklog();
  };

  if (isBoardLoading) return <Loader />;
  if (!board) return <div>Board not found</div>;

  const canManage = true; // Simulating permission. In real project, read from workspace/project permissions.

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* 1. Header */}
      <BoardHeader
        board={board}
        canManage={canManage}
        onFavorite={() => favoriteMutation.mutate(boardId)}
        onPin={() => pinMutation.mutate(boardId)}
        onSettings={() => router.push(`/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/settings`)}
        onArchive={() => archiveBoardMutation.mutate(boardId)}
        onDuplicate={() => {
          const nName = prompt('Enter name for duplicate board:', `${board.name} Copy`);
          if (nName?.trim()) duplicateBoardMutation.mutate({ boardId, name: nName });
        }}
        onDelete={() => {
          if (confirm('Permanently delete this board? All ordering positions will be lost.')) {
            deleteBoardMutation.mutate(boardId);
          }
        }}
      />

      {/* 2. Stats Dashboard */}
      {viewMode === 'kanban' && <BoardStatsBar stats={stats} loading={isStatsLoading} />}

      {/* 3. Toolbar */}
      <BoardToolbar
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        filters={filters}
        onFiltersChange={setFilters}
        onRefresh={handleRefresh}
        swimlaneBy={swimlaneBy}
        onSwimlaneChange={setSwimlaneBy}
        compact={compact}
        onCompactChange={setCompact}
      />

      {/* 4. Active filters panel */}
      <div style={{ padding: '8px 24px 0 24px', background: 'var(--tf-color-bg-page)' }}>
        <BoardFilters projectId={projectId} filters={filters} onFiltersChange={setFilters} />
      </div>

      {/* 5. View Area */}
      <div style={{ flexGrow: 1, background: 'var(--tf-color-bg-page)', overflowY: 'auto' }}>
        {isIssuesLoading ? (
          <Loader />
        ) : viewMode === 'kanban' ? (
          swimlaneBy === 'none' ? (
            <KanbanBoard
              boardId={boardId}
              columns={filteredColumns}
              canManage={canManage}
              onColumnsChange={setLocalColumns}
              onIssueClick={handleIssueClick}
              onIssueContextMenu={handleIssueContextMenuAction}
              onQuickCreate={(colId, statId, title) =>
                quickCreateMutation.mutate({ title, statusId: statId, columnId: colId })
              }
              onEditColumn={setEditingColumn}
              onDeleteColumn={(colId) => deleteColumnMutation.mutate(colId)}
              onArchiveColumn={(colId) => archiveColumnMutation.mutate(colId)}
              onAddColumn={() => setIsAddColumnOpen(true)}
              compact={compact}
            />
          ) : (
            <div style={{ padding: '0 24px 24px 24px' }}>
              {swimlanes.map((lane) => {
                const isExpanded = expandedSwimlanes[lane.id] !== false;
                return (
                  <div key={lane.id}>
                    <SwimlaneHeader
                      title={lane.title}
                      count={lane.issueCount}
                      avatarUrl={lane.avatarUrl}
                      color={lane.color}
                      expanded={isExpanded}
                      onToggle={() => toggleSwimlane(lane.id)}
                    />
                    {isExpanded && (
                      <div style={{ marginLeft: 8, marginTop: 4 }}>
                        <KanbanBoard
                          boardId={boardId}
                          columns={lane.columns}
                          canManage={canManage}
                          onColumnsChange={setLocalColumns}
                          onIssueClick={handleIssueClick}
                          onIssueContextMenu={handleIssueContextMenuAction}
                          onQuickCreate={(colId, statId, title) =>
                            quickCreateMutation.mutate({ title, statusId: statId, columnId: colId })
                          }
                          onEditColumn={setEditingColumn}
                          onDeleteColumn={(colId) => deleteColumnMutation.mutate(colId)}
                          onArchiveColumn={(colId) => archiveColumnMutation.mutate(colId)}
                          onAddColumn={() => setIsAddColumnOpen(true)}
                          compact={compact}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : viewMode === 'list' ? (
          <div style={{ padding: 24 }}>
            {allFilteredIssues.length === 0 ? (
              <div>No issues match filters</div>
            ) : (
              allFilteredIssues.map((issue) => (
                <IssueRow
                  key={issue._id}
                  issue={issue as any}
                  onClick={() => handleIssueClick(issue)}
                />
              ))
            )}
          </div>
        ) : viewMode === 'table' ? (
          <div style={{ padding: 24 }}>
            <IssueTable
              issues={allFilteredIssues as any}
              onRowClick={handleIssueClick as any}
              selectedRowKeys={selectedKeys}
              onSelectionChange={setSelectedKeys}
              loading={false}
            />
          </div>
        ) : (
          <div style={{ padding: 24 }}>
            <BacklogList
              issues={backlogData?.issues ?? []}
              loading={isBacklogLoading}
              onIssueClick={handleIssueClick}
              onMoveToBoard={(issueId) => {
                if (columns.length === 0) {
                  message.error('Please add at least one column to the board first.');
                  return;
                }
                // Default to moving to the first column
                moveBacklogMutation.mutate({ issueId, targetColumnId: columns[0].id });
              }}
            />
          </div>
        )}
      </div>

      {/* Column creation modal */}
      <Modal
        title="Add Status Column"
        open={isAddColumnOpen}
        onOk={handleAddColumn}
        onCancel={() => setIsAddColumnOpen(false)}
        confirmLoading={createColumnMutation.isPending}
      >
        <Form form={addColumnForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="name"
            label="Column Name"
            rules={[{ required: true, message: 'Name is required' }]}
          >
            <Input placeholder="e.g. Needs Review" />
          </Form.Item>

          <Form.Item
            name="statusId"
            label="Status Mapping"
            rules={[{ required: true, message: 'Status mapping is required' }]}
            help="Link this column to a project workflow status step"
          >
            <Select placeholder="Select project status step">
              {(projectStatuses ?? []).map((status) => (
                <Select.Option key={status.id} value={status.id}>
                  {status.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="wipLimit"
            label="WIP Limit (Work In Progress)"
            help="Set warning flag when column exceeds this number of issues"
          >
            <Input placeholder="Leave blank for unlimited" type="number" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Column edit modal */}
      <ColumnSettingsModal
        open={!!editingColumn}
        column={editingColumn}
        onSave={handleSaveColumnSettings}
        onClose={() => setEditingColumn(null)}
        loading={updateColumnMutation.isPending}
      />
    </div>
  );
}
