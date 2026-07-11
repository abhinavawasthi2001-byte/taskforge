'use client';

import { Flex, Typography } from 'antd';
import { Bookmark, Search as SearchIcon } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ListRowsSkeleton } from '@/components/ui/ListRowsSkeleton';
import { messageHelper } from '@/components/ui/messageHelper';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { Tag } from '@/components/ui/Tag';
import { IssueQuickViewDrawer } from '@/components/issue/IssueQuickViewDrawer';
import { QueryBuilder, SavedSearchCard, SavedSearchFormModal, SearchResultRow } from '@/components/search';
import { useSavedSearches } from '@/hooks/useSavedSearches';
import { favoriteApi } from '@/services/favorite.service';
import { pinnedItemApi } from '@/services/pinnedItem.service';
import { searchApi } from '@/services/search.service';
import type { SavedSearch, SearchIssueHit } from '@/types/search.types';
import { getErrorMessage } from '@/utils/getErrorMessage.util';

const SMART_VIEWS: { label: string; query: string }[] = [
  { label: 'Assigned to Me', query: 'assignee = Me' },
  { label: 'Reported by Me', query: 'reporter = Me' },
  { label: 'Overdue', query: 'due < Today' },
  { label: 'High Priority', query: 'priority = High' },
  { label: 'Blocked', query: 'status = Blocked' },
  { label: 'Recently Updated', query: 'updated > LastWeek order by updated desc' },
  { label: 'Completed This Week', query: 'completed > ThisWeek' },
];

function SavedViewsTab({ workspaceId, onRun }: { workspaceId: string; onRun: (query: string) => void }) {
  const { data, isLoading, refetch } = useSavedSearches(workspaceId);
  const [editing, setEditing] = useState<SavedSearch | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggleFavorite = async (savedSearch: SavedSearch) => {
    try {
      if (savedSearch.isFavorite) {
        // Favorites are addressed by their OWN id, not the entity's — list first, then remove.
        const favorites = await favoriteApi.list('savedSearch');
        const match = favorites.find((f) => f.entityId === savedSearch.id);
        if (match) await favoriteApi.remove(match.id);
      } else {
        await favoriteApi.add('savedSearch', savedSearch.id);
      }
      refetch();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  const togglePin = async (savedSearch: SavedSearch) => {
    try {
      if (savedSearch.isPinned) {
        const pinnedItems = await pinnedItemApi.list('savedSearch');
        const match = pinnedItems.find((p) => p.entityId === savedSearch.id);
        if (match) await pinnedItemApi.remove(match.id);
      } else {
        await pinnedItemApi.add('savedSearch', savedSearch.id);
      }
      refetch();
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    }
  };

  if (isLoading || !data) {
    return <ListRowsSkeleton rows={4} avatarSize={0} lines={2} />;
  }

  return (
    <Flex vertical gap={20}>
      <div>
        <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
          My saved searches
        </Typography.Text>
        {data.mine.length === 0 ? (
          <EmptyState description="No saved searches yet — run a search, then click Save" />
        ) : (
          <Flex vertical gap={8} style={{ marginTop: 8 }}>
            {data.mine.map((savedSearch) => (
              <SavedSearchCard
                key={savedSearch.id}
                savedSearch={savedSearch}
                onRun={() => onRun(savedSearch.queryString)}
                onEdit={() => {
                  setEditing(savedSearch);
                  setFormOpen(true);
                }}
                onDuplicate={() =>
                  searchApi
                    .duplicateSavedSearch(savedSearch.id)
                    .then(() => refetch())
                    .catch((error) => messageHelper.error(getErrorMessage(error)))
                }
                onDelete={() =>
                  searchApi
                    .deleteSavedSearch(savedSearch.id)
                    .then(() => refetch())
                    .catch((error) => messageHelper.error(getErrorMessage(error)))
                }
                onToggleFavorite={() => toggleFavorite(savedSearch)}
                onTogglePin={() => togglePin(savedSearch)}
              />
            ))}
          </Flex>
        )}
      </div>

      {data.shared.length > 0 && (
        <div>
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
            Shared with this workspace
          </Typography.Text>
          <Flex vertical gap={8} style={{ marginTop: 8 }}>
            {data.shared.map((savedSearch) => (
              <SavedSearchCard key={savedSearch.id} savedSearch={savedSearch} onRun={() => onRun(savedSearch.queryString)} />
            ))}
          </Flex>
        </div>
      )}

      <SavedSearchFormModal
        open={formOpen}
        savedSearch={editing}
        loading={saving}
        onSubmit={async (values) => {
          setSaving(true);
          try {
            if (editing) {
              await searchApi.updateSavedSearch(editing.id, values);
            } else {
              await searchApi.createSavedSearch({ workspaceId, ...values });
            }
            setFormOpen(false);
            setEditing(null);
            refetch();
          } catch (error) {
            messageHelper.error(getErrorMessage(error));
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => {
          setFormOpen(false);
          setEditing(null);
        }}
      />
    </Flex>
  );
}

/** Advanced Issue Search — Query Language + visual Query Builder, Smart View presets, and (via the "Saved Views" tab) Saved Searches. One page, tabbed, per this phase's page-consolidation convention. */
export default function WorkspaceSearchPage() {
  const { id: workspaceId } = useParams<{ id: string }>();

  const [queryString, setQueryString] = useState('');
  const [items, setItems] = useState<SearchIssueHit[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [previewIssueId, setPreviewIssueId] = useState<string | null>(null);
  const [previewProjectId, setPreviewProjectId] = useState<string>('');

  const runSearch = async (query: string) => {
    setQueryString(query);
    setIsLoading(true);
    setHasSearched(true);
    try {
      const page = await searchApi.searchIssues({ q: query, workspaceId, limit: 30 });
      setItems(page.items);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (!cursor) return;
    setIsLoadingMore(true);
    try {
      const page = await searchApi.searchIssues({ q: queryString, workspaceId, cursor, limit: 30 });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      messageHelper.error(getErrorMessage(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Advanced Search"
        subtitle="Query Language, a visual builder, and saved views for issues across every project you can see"
      />

      <Tabs
        defaultActiveKey="search"
        items={[
          {
            key: 'search',
            label: (
              <Flex align="center" gap={6}>
                <SearchIcon size={13} /> Search
              </Flex>
            ),
            children: (
              <Flex vertical gap={16}>
                <Flex gap={6} wrap="wrap">
                  {SMART_VIEWS.map((view) => (
                    <Tag
                      key={view.label}
                      style={{ cursor: 'pointer' }}
                      onClick={() => runSearch(view.query)}
                    >
                      {view.label}
                    </Tag>
                  ))}
                </Flex>

                <QueryBuilder value={queryString} onChange={setQueryString} />

                <Flex gap={8}>
                  <Button type="primary" icon={<SearchIcon size={14} />} onClick={() => runSearch(queryString)}>
                    Search
                  </Button>
                  <Button icon={<Bookmark size={14} />} onClick={() => setSaveOpen(true)}>
                    Save this search
                  </Button>
                </Flex>

                {isLoading ? (
                  <ListRowsSkeleton rows={6} avatarSize={0} lines={1} />
                ) : !hasSearched ? (
                  <EmptyState description="Pick a Smart View above, or build/type a query and search" />
                ) : items.length === 0 ? (
                  <EmptyState description="No matching issues" />
                ) : (
                  <Flex vertical gap={6}>
                    {items.map((issue) => (
                      <SearchResultRow
                        key={issue.id}
                        issue={issue}
                        onClick={() => {
                          setPreviewIssueId(issue.id);
                          setPreviewProjectId(issue.projectId);
                        }}
                      />
                    ))}
                    {cursor && (
                      <Button loading={isLoadingMore} onClick={handleLoadMore} style={{ alignSelf: 'center' }}>
                        Load more
                      </Button>
                    )}
                  </Flex>
                )}
              </Flex>
            ),
          },
          {
            key: 'saved',
            label: (
              <Flex align="center" gap={6}>
                <Bookmark size={13} /> Saved Views
              </Flex>
            ),
            children: <SavedViewsTab workspaceId={workspaceId} onRun={runSearch} />,
          },
        ]}
      />

      <SavedSearchFormModal
        open={saveOpen}
        initialQueryString={queryString}
        onSubmit={async (values) => {
          await searchApi.createSavedSearch({ workspaceId, ...values }).catch((error) => {
            messageHelper.error(getErrorMessage(error));
            throw error;
          });
          messageHelper.success('Saved search created');
          setSaveOpen(false);
        }}
        onCancel={() => setSaveOpen(false)}
      />

      <IssueQuickViewDrawer
        issueId={previewIssueId}
        workspaceId={workspaceId}
        projectId={previewProjectId}
        onClose={() => setPreviewIssueId(null)}
        onChanged={() => runSearch(queryString)}
      />
    </div>
  );
}
