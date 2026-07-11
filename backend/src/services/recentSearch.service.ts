import type { RecentSearchDto } from '@/interfaces/search.interface';
import { recentSearchRepository } from '@/repositories/recentSearch.repository';
import { toRecentSearchDto } from '@/utils/searchMapper.util';

export const recentSearchService = {
  async listForUser(userId: string, limit: number): Promise<RecentSearchDto[]> {
    const rows = await recentSearchRepository.listForUser(userId, limit);
    return rows.map(toRecentSearchDto);
  },

  async remove(id: string, userId: string): Promise<void> {
    await recentSearchRepository.deleteById(id, userId);
  },

  async clear(userId: string): Promise<void> {
    await recentSearchRepository.clearForUser(userId);
  },
};
