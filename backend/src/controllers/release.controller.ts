import type { Request, Response } from 'express';

import { releaseService } from '@/services/release.service';
import { releaseNoteRepository } from '@/repositories/releaseNote.repository';
import { sendSuccess } from '@/utils/apiResponse.util';

// ── Version Registry Controllers ─────────────────────────────────────────────

export async function createVersion(req: Request, res: Response): Promise<void> {
  const version = await releaseService.createVersion(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Version created', data: { version } });
}

export async function listVersions(req: Request, res: Response): Promise<void> {
  const { projectId } = req.query as { projectId: string };
  const versions = await releaseService.listVersions(projectId);
  sendSuccess(res, { message: 'Versions retrieved', data: { items: versions } });
}

// ── Release Controllers ──────────────────────────────────────────────────────

export async function createRelease(req: Request, res: Response): Promise<void> {
  const release = await releaseService.createRelease(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Release created', data: { release } });
}

export async function listReleases(req: Request, res: Response): Promise<void> {
  const { projectId } = req.query as { projectId: string };
  const releases = await releaseService.listReleases(projectId);
  sendSuccess(res, { message: 'Releases retrieved', data: { items: releases } });
}

export async function updateRelease(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const release = await releaseService.updateRelease(id, req.body);
  sendSuccess(res, { message: 'Release updated', data: { release } });
}

export async function deleteRelease(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await releaseService.deleteRelease(id);
  sendSuccess(res, { message: 'Release deleted' });
}

export async function getReleaseNotes(req: Request, res: Response): Promise<void> {
  const releaseId = req.params.id as string;
  const notes = await releaseNoteRepository.findByRelease(releaseId);
  sendSuccess(res, { message: 'Release notes retrieved', data: { notes } });
}

export async function publishRelease(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  const { notesContent } = req.body as { notesContent?: string };

  const release = await releaseService.publishRelease(id, notesContent);
  sendSuccess(res, { message: 'Release published', data: { release } });
}
