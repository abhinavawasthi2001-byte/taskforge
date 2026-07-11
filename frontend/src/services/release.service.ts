import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { CursorPage } from '@/types/board.types';
import type { RichTextDoc } from '@/types/issue.types';
import type { Release, ReleaseDetail, ReleaseNote, ReleaseStatus } from '@/types/release.types';

export interface ListReleasesParams {
  projectId: string;
  status?: ReleaseStatus;
  cursor?: string;
  limit?: number;
}

export interface CreateReleaseValues {
  projectId: string;
  name: string;
  version: string;
  description?: string;
  targetDate?: string;
}

export interface UpdateReleaseValues {
  name?: string;
  version?: string;
  description?: string;
  targetDate?: string | null;
  status?: ReleaseStatus;
}

export interface UpsertReleaseNoteValues {
  content: RichTextDoc | null;
  contentText: string;
  isPublished?: boolean;
}

/** All `/api/releases` calls live here — components/hooks never touch axios directly. */
export const releaseApi = {
  async list(params: ListReleasesParams): Promise<CursorPage<Release>> {
    const { data } = await httpClient.get<ApiSuccessResponse<CursorPage<Release>>>('/releases', {
      params,
    });
    return data.data!;
  },

  async create(values: CreateReleaseValues): Promise<Release> {
    const { data } = await httpClient.post<ApiSuccessResponse<{ release: Release }>>(
      '/releases',
      values,
    );
    return data.data!.release;
  },

  /** Returns the release + its note + attached issues — the Release Details page needs exactly one request. */
  async getById(id: string): Promise<ReleaseDetail> {
    const { data } = await httpClient.get<ApiSuccessResponse<ReleaseDetail>>(`/releases/${id}`);
    return data.data!;
  },

  async update(id: string, values: UpdateReleaseValues): Promise<Release> {
    const { data } = await httpClient.patch<ApiSuccessResponse<{ release: Release }>>(
      `/releases/${id}`,
      values,
    );
    return data.data!.release;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/releases/${id}`);
  },

  async getNote(id: string): Promise<ReleaseNote | null> {
    const { data } = await httpClient.get<ApiSuccessResponse<{ note: ReleaseNote | null }>>(
      `/releases/${id}/note`,
    );
    return data.data!.note;
  },

  async saveNote(id: string, values: UpsertReleaseNoteValues): Promise<ReleaseNote> {
    const { data } = await httpClient.put<ApiSuccessResponse<{ note: ReleaseNote }>>(
      `/releases/${id}/note`,
      values,
    );
    return data.data!.note;
  },

  async attachIssue(id: string, issueId: string): Promise<void> {
    await httpClient.post(`/releases/${id}/issues`, { issueId });
  },

  async detachIssue(id: string, issueId: string): Promise<void> {
    await httpClient.delete(`/releases/${id}/issues/${issueId}`);
  },
};
