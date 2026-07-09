import type {
  CursorPageDto,
  IssueActivityDto,
  IssueHistoryDto,
} from '@/interfaces/issue.interface';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueHistoryRepository } from '@/repositories/issueHistory.repository';
import { resolveLimit } from '@/utils/cursorPagination.util';
import { toIssueActivityDto, toIssueHistoryDto } from '@/utils/issueMapper.util';

/** GET /api/issues/:id/activity and GET /api/issues/:id/history — both read-only, thin enough to share one service file. */
export const issueActivityService = {
  async listActivity(
    issueId: string,
    options: { cursor?: string; limit?: number },
  ): Promise<CursorPageDto<IssueActivityDto>> {
    const page = await issueActivityRepository.listForIssue(issueId, {
      cursor: options.cursor,
      limit: resolveLimit(options.limit),
    });
    return { items: page.items.map(toIssueActivityDto), nextCursor: page.nextCursor };
  },

  async listHistory(
    issueId: string,
    options: { cursor?: string; limit?: number },
  ): Promise<CursorPageDto<IssueHistoryDto>> {
    const page = await issueHistoryRepository.listForIssue(issueId, {
      cursor: options.cursor,
      limit: resolveLimit(options.limit),
    });
    return { items: page.items.map(toIssueHistoryDto), nextCursor: page.nextCursor };
  },
};
