import type { PopulatedIssue } from './board.types';

export interface SavedSearch {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  projectId: string | null;
  name: string;
  queryText: string;
  queryData: Record<string, unknown>;
  isPublic: boolean;
  type: 'issue' | 'project' | 'global';
  createdAt: string;
  updatedAt: string;
}

export interface RecentSearch {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  queryText: string;
  createdAt: string;
}

export interface Favorite {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  targetType: 'issue' | 'project' | 'board' | 'search';
  targetId: string;
  createdAt: string;
}

export interface PinnedItem {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  targetType: 'project' | 'board' | 'search';
  targetId: string;
  createdAt: string;
}

export interface RecentItem {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string;
  targetType: 'project' | 'issue' | 'board' | 'sprint';
  targetId: string;
  viewedAt: string;
}

export interface Note {
  id: string;
  _id?: string;
  userId: string;
  workspaceId: string | null;
  title: string;
  content: string;
  isPinned: boolean;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface GlobalSearchResult {
  issues: PopulatedIssue[];
  projects: Array<{
    id: string;
    _id?: string;
    name: string;
    key: string;
    description: string;
  }>;
  boards: Array<{
    id: string;
    _id?: string;
    name: string;
    projectId: string;
  }>;
  sprints: Array<{
    id: string;
    _id?: string;
    name: string;
    projectId: string;
    status: string;
  }>;
  notes: Note[];
}
