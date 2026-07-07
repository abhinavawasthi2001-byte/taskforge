import { Types } from 'mongoose';

import { workflowRepository } from '@/repositories/workflow.repository';
import type { IWorkflow } from '@/models/workflow.model';

export const workflowService = {
  async createWorkflow(data: {
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    title: string;
    description?: string | null;
    states: string[];
    transitions?: any[];
  }): Promise<IWorkflow> {
    return workflowRepository.create({
      workspaceId: new Types.ObjectId(data.workspaceId),
      projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
      title: data.title,
      description: data.description || null,
      states: data.states,
      transitions: data.transitions || [],
      isPublished: false,
    });
  },

  async listWorkflows(workspaceId: string, projectId?: string | null): Promise<IWorkflow[]> {
    return workflowRepository.findList(workspaceId, projectId);
  },

  async updateWorkflow(id: string, updates: Partial<IWorkflow>): Promise<IWorkflow | null> {
    return workflowRepository.updateById(id, updates);
  },

  async deleteWorkflow(id: string): Promise<void> {
    await workflowRepository.delete(id);
  },

  /**
   * Validates if a status transition is permitted under active workflows.
   */
  async validateTransition(
    workspaceId: string,
    projectId: string | null,
    fromState: string,
    toState: string,
    userRoles: string[],
  ): Promise<boolean> {
    const workflows = await workflowRepository.findList(workspaceId, projectId);
    const activeWorkflow = workflows.find((w) => w.isPublished);

    // If no workflow published, default to allowing all transitions
    if (!activeWorkflow) return true;

    // Check if transition is defined
    const transition = activeWorkflow.transitions.find(
      (t) => t.fromState === fromState && t.toState === toState,
    );

    if (!transition) return false;

    // Check role restrictions
    if (transition.requiredRoles.length > 0) {
      const hasRole = userRoles.some((r) => transition.requiredRoles.includes(r));
      if (!hasRole) return false;
    }

    return true;
  },
};
