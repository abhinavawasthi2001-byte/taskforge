import type { Request, Response } from 'express';

import { customFieldService } from '@/services/customField.service';
import { ApiError } from '@/utils/ApiError.util';
import { sendSuccess } from '@/utils/apiResponse.util';

export async function createField(req: Request, res: Response): Promise<void> {
  const field = await customFieldService.createField(req.body);
  sendSuccess(res, { statusCode: 201, message: 'Custom field created', data: { field } });
}

export async function listFields(req: Request, res: Response): Promise<void> {
  const { workspaceId, projectId } = req.query as { workspaceId: string; projectId?: string };

  if (!workspaceId) throw new ApiError(422, 'workspaceId query param is required');

  const fields = await customFieldService.listFields(workspaceId, projectId || null);
  sendSuccess(res, { message: 'Custom fields retrieved', data: { items: fields } });
}

export async function deleteField(req: Request, res: Response): Promise<void> {
  const id = req.params.id as string;
  await customFieldService.deleteField(id);
  sendSuccess(res, { message: 'Custom field deleted' });
}

export async function setFieldValue(req: Request, res: Response): Promise<void> {
  const issueId = req.params.issueId as string;
  const { fieldId, value } = req.body;

  await customFieldService.setFieldValue(issueId, fieldId, value);
  sendSuccess(res, { message: 'Field value updated' });
}

export async function getFieldValues(req: Request, res: Response): Promise<void> {
  const issueId = req.params.issueId as string;
  const values = await customFieldService.getFieldValues(issueId);
  sendSuccess(res, { message: 'Field values retrieved', data: { items: values } });
}
