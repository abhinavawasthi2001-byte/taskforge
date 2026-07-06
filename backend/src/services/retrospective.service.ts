
import { sprintRetrospectiveRepository } from '@/repositories/sprintRetrospective.repository';
import type { ISprintRetrospective } from '@/models/sprintRetrospective.model';
import { ApiError } from '@/utils/ApiError.util';

export const retrospectiveService = {
  async addRetroItem(data: Partial<ISprintRetrospective>): Promise<ISprintRetrospective> {
    if (!data.sprintId) throw new ApiError(422, 'sprintId is required');
    if (!data.projectId) throw new ApiError(422, 'projectId is required');
    if (!data.userId) throw new ApiError(422, 'userId is required');
    if (!data.category) throw new ApiError(422, 'category is required');
    if (!data.content) throw new ApiError(422, 'content is required');

    return sprintRetrospectiveRepository.create(data);
  },

  async listRetroItems(sprintId: string): Promise<ISprintRetrospective[]> {
    return sprintRetrospectiveRepository.findBySprint(sprintId);
  },

  async toggleVote(id: string, userId: string): Promise<ISprintRetrospective> {
    const item = await sprintRetrospectiveRepository.vote(id, userId);
    if (!item) throw new ApiError(404, 'Retro item not found');
    return item;
  },

  async addComment(
    id: string,
    comment: { userId: string; username: string; avatarUrl: string | null; content: string },
  ): Promise<ISprintRetrospective> {
    if (!comment.content) throw new ApiError(422, 'Comment content is required');

    const item = await sprintRetrospectiveRepository.addComment(id, comment);
    if (!item) throw new ApiError(404, 'Retro item not found');
    return item;
  },

  async deleteRetroItem(id: string, userId: string): Promise<void> {
    const item = await sprintRetrospectiveRepository.findById(id);
    if (!item) throw new ApiError(404, 'Retro item not found');

    // Retro items can only be deleted by the creator
    if (item.userId.toString() !== userId) {
      throw new ApiError(403, 'You can only delete your own retrospective cards');
    }

    await sprintRetrospectiveRepository.deleteById(id);
  },
};
