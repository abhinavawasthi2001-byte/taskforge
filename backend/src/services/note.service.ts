
import { noteRepository } from '@/repositories/note.repository';
import type { INote } from '@/models/note.model';
import { ApiError } from '@/utils/ApiError.util';

export const noteService = {
  async createNote(data: Partial<INote>): Promise<INote> {
    if (!data.userId) throw new ApiError(422, 'userId is required');
    if (!data.title) throw new ApiError(422, 'title is required');

    return noteRepository.create(data);
  },

  async updateNote(id: string, userId: string, data: Partial<INote>): Promise<INote> {
    const note = await noteRepository.findById(id);
    if (!note) throw new ApiError(404, 'Note not found');

    if (note.userId.toString() !== userId) {
      throw new ApiError(403, 'You do not have permission to modify this note');
    }

    const updated = await noteRepository.updateById(id, { $set: data });
    return updated!;
  },

  async deleteNote(id: string, userId: string): Promise<void> {
    const note = await noteRepository.findById(id);
    if (!note) throw new ApiError(404, 'Note not found');

    if (note.userId.toString() !== userId) {
      throw new ApiError(403, 'You do not have permission to delete this note');
    }

    await noteRepository.deleteById(id);
  },
};
