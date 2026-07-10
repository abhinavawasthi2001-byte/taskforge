'use client';

import { Flex, Typography } from 'antd';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { confirmModal } from '@/components/ui/Modal';
import { messageHelper } from '@/components/ui/messageHelper';
import { Tag } from '@/components/ui/Tag';
import { BoardFormModal, BoardHeader, ColumnFormModal } from '@/components/board';
import { ConfirmationModal } from '@/components/workspace/ConfirmationModal';
import { ROUTES } from '@/constants/routes.constants';
import { useBoard } from '@/hooks/useBoard';
import { useBoardRealtime } from '@/hooks/useBoardRealtime';
import { useProject } from '@/hooks/useProject';
import { useProjectTaxonomy } from '@/hooks/useProjectTaxonomy';
import { boardApi } from '@/services/board.service';
import type { BoardColumn } from '@/types/board.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

export default function BoardSettingsPage() {
  const { id: workspaceId, projectId, boardId } = useParams<{
    id: string;
    projectId: string;
    boardId: string;
  }>();
  const router = useRouter();
  const { data: project } = useProject(projectId);
  const { data, refetch } = useBoard(boardId);
  const { statuses } = useProjectTaxonomy(projectId);
  useBoardRealtime(projectId, boardId);

  const [editOpen, setEditOpen] = useState(false);
  const [savingBoard, setSavingBoard] = useState(false);
  const [editingColumn, setEditingColumn] = useState<BoardColumn | null>(null);
  const [createColumnOpen, setCreateColumnOpen] = useState(false);
  const [savingColumn, setSavingColumn] = useState(false);
  const [deleteBoardOpen, setDeleteBoardOpen] = useState(false);

  const canManage = project?.myPermissions.includes('board:manage') ?? false;

  if (!data) return null;
  const { board } = data;
  const columns = [...board.columns].sort((a, b) => a.order - b.order);

  const moveColumn = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= columns.length) return;
    const reordered = [...columns];
    [reordered[index], reordered[target]] = [reordered[target]!, reordered[index]!];
    await boardApi.reorderColumns(boardId, reordered.map((c) => c.id));
    refetch();
  };

  const handleDeleteColumn = (columnId: string) => {
    confirmModal({
      title: 'Delete this column?',
      content: 'Its cards move to the Backlog — nothing is deleted.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: () =>
        boardApi
          .deleteColumn(columnId)
          .then(() => refetch())
          .catch((error) => messageHelper.error(getErrorMessage(error))),
    });
  };

  return (
    <div>
      <BoardHeader
        board={board}
        workspaceId={workspaceId}
        projectId={projectId}
        active="settings"
        canManage={canManage}
        onToggleFavorite={() => boardApi.toggleFavorite(boardId).then(() => refetch())}
        onTogglePin={() => boardApi.togglePin(boardId).then(() => refetch())}
      />

      <Flex vertical gap={16}>
        <DashboardCard
          title="General"
          extra={canManage ? <Button size="small" onClick={() => setEditOpen(true)}>Edit</Button> : null}
        >
          <Flex vertical gap={4}>
            <Typography.Text type="secondary">{board.description || 'No description'}</Typography.Text>
            <Flex gap={8}>
              <Tag>{board.type}</Tag>
              {board.visibility === 'private' && <Tag>Private</Tag>}
            </Flex>
          </Flex>
        </DashboardCard>

        <DashboardCard
          title="Columns"
          extra={
            canManage ? (
              <Button size="small" icon={<Plus size={14} />} onClick={() => setCreateColumnOpen(true)}>
                Add column
              </Button>
            ) : null
          }
        >
          <Flex vertical gap={8}>
            {columns.map((column, index) => (
              <Flex
                key={column.id}
                align="center"
                gap={10}
                style={{
                  border: '1px solid var(--tf-color-border)',
                  borderRadius: 'var(--tf-radius-control)',
                  padding: '8px 12px',
                }}
              >
                <span
                  style={{ width: 10, height: 10, borderRadius: '50%', background: column.color }}
                />
                <Typography.Text style={{ flex: 1 }}>{column.name}</Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {column.issueCount} issues{column.wipLimit ? ` · WIP ${column.wipLimit}` : ''}
                </Typography.Text>
                {canManage && (
                  <Flex gap={2}>
                    <Button
                      type="text"
                      size="small"
                      icon={<ArrowUp size={13} />}
                      disabled={index === 0}
                      onClick={() => moveColumn(index, -1)}
                    />
                    <Button
                      type="text"
                      size="small"
                      icon={<ArrowDown size={13} />}
                      disabled={index === columns.length - 1}
                      onClick={() => moveColumn(index, 1)}
                    />
                    <Button type="text" size="small" onClick={() => setEditingColumn(column)}>
                      Edit
                    </Button>
                    <Button
                      type="text"
                      size="small"
                      danger
                      icon={<Trash2 size={13} />}
                      onClick={() => handleDeleteColumn(column.id)}
                    />
                  </Flex>
                )}
              </Flex>
            ))}
          </Flex>
        </DashboardCard>

        {canManage && (
          <DashboardCard title="Danger zone" style={{ borderColor: 'var(--tf-color-danger)' }}>
            <Flex justify="space-between" align="center">
              <Typography.Text type="secondary">
                Deleting a board removes its columns and card placements. Issues themselves are kept.
              </Typography.Text>
              <Button danger onClick={() => setDeleteBoardOpen(true)}>
                Delete board
              </Button>
            </Flex>
          </DashboardCard>
        )}
      </Flex>

      <BoardFormModal
        open={editOpen}
        board={board}
        loading={savingBoard}
        onSubmit={async (values) => {
          setSavingBoard(true);
          try {
            await boardApi.update(boardId, values);
            messageHelper.success('Board updated');
            setEditOpen(false);
            refetch();
          } catch (error) {
            messageHelper.error(getErrorMessage(error));
          } finally {
            setSavingBoard(false);
          }
        }}
        onCancel={() => setEditOpen(false)}
      />

      <ColumnFormModal
        open={createColumnOpen || editingColumn !== null}
        column={editingColumn}
        statuses={statuses}
        loading={savingColumn}
        onSubmit={async (values) => {
          setSavingColumn(true);
          try {
            if (editingColumn) {
              await boardApi.updateColumn(editingColumn.id, values);
            } else {
              await boardApi.createColumn(boardId, values);
            }
            setCreateColumnOpen(false);
            setEditingColumn(null);
            refetch();
          } catch (error) {
            messageHelper.error(getErrorMessage(error));
          } finally {
            setSavingColumn(false);
          }
        }}
        onCancel={() => {
          setCreateColumnOpen(false);
          setEditingColumn(null);
        }}
      />

      <ConfirmationModal
        open={deleteBoardOpen}
        title="Delete this board?"
        description="This cannot be undone. Columns and card placements on this board are removed — the issues themselves are not."
        confirmText={board.name}
        confirmLabel="Delete board"
        onConfirm={() =>
          boardApi
            .remove(boardId)
            .then(() => {
              messageHelper.success('Board deleted');
              router.push(ROUTES.projectBoards(workspaceId, projectId));
            })
            .catch((error) => messageHelper.error(getErrorMessage(error)))
        }
        onCancel={() => setDeleteBoardOpen(false)}
      />
    </div>
  );
}
