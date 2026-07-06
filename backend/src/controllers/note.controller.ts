import type { Request, Response } from 'express';

import { noteService } from '@/services/note.service';
import { noteRepository } from '@/repositories/note.repository';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createNote(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const note = await noteService.createNote({
    userId: userId as any,
    ...req.body,
  });

  sendSuccess(res, { statusCode: 201, message: 'Note created', data: { note } });
}

export async function listNotes(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const { workspaceId } = req.query as { workspaceId?: string };

  const notes = await noteRepository.findList(userId, workspaceId || null);
  sendSuccess(res, { message: 'Notes retrieved', data: { items: notes } });
}

export async function updateNote(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const id = req.params.id as string;

  const note = await noteService.updateNote(id, userId, req.body);
  sendSuccess(res, { message: 'Note updated', data: { note } });
}

export async function deleteNote(req: Request, res: Response): Promise<void> {
  const userId = req.auth!.userId;
  const id = req.params.id as string;

  await noteService.deleteNote(id, userId);
  sendSuccess(res, { message: 'Note deleted' });
}
