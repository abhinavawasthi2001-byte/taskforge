import { Types } from 'mongoose';

import { automationRepository } from '@/repositories/automation.repository';
import { IssueModel } from '@/models/issue.model';
import { logger } from '@/utils/logger.util';

export const automationService = {
  async createRule(data: {
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    title: string;
    trigger: 'issue_created' | 'status_changed' | 'comment_added';
    conditions: any[];
    actions: any[];
  }): Promise<any> {
    return automationRepository.createRule({
      workspaceId: new Types.ObjectId(data.workspaceId),
      projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
      title: data.title,
      trigger: data.trigger,
      conditions: data.conditions,
      actions: data.actions,
      isActive: true,
    });
  },

  async listRules(workspaceId: string, projectId?: string | null): Promise<any[]> {
    return automationRepository.findRules(workspaceId, projectId);
  },

  async updateRule(id: string, updates: any): Promise<any> {
    return automationRepository.updateRule(id, updates);
  },

  async deleteRule(id: string): Promise<void> {
    await automationRepository.deleteRule(id);
  },

  /**
   * Main automation dispatcher engine.
   * Runs conditions check and performs automation rule actions asynchronously.
   */
  async triggerAutomation(
    workspaceId: string | Types.ObjectId,
    trigger: 'issue_created' | 'status_changed' | 'comment_added',
    issue: any,
  ): Promise<void> {
    try {
      const activeRules = await automationRepository.findRulesByTrigger(workspaceId, trigger);
      if (activeRules.length === 0) return;

      for (const rule of activeRules) {
        let conditionPassed = true;

        // Verify conditions matching issue properties
        for (const cond of rule.conditions) {
          const actualValue = String(issue[cond.field] || '');
          if (cond.operator === 'equals' && actualValue !== cond.value) {
            conditionPassed = false;
            break;
          }
          if (cond.operator === 'not_equals' && actualValue === cond.value) {
            conditionPassed = false;
            break;
          }
          if (cond.operator === 'contains' && !actualValue.includes(cond.value)) {
            conditionPassed = false;
            break;
          }
        }

        if (conditionPassed) {
          logger.info(`Executing automation rule: ${rule.title} for issue ${issue._id || issue.id}`);

          // Execute action block
          for (const act of rule.actions) {
            if (act.type === 'assign_user') {
              await IssueModel.findByIdAndUpdate(issue._id || issue.id, {
                assigneeId: new Types.ObjectId(act.value),
              }).exec();
            } else if (act.type === 'change_status') {
              await IssueModel.findByIdAndUpdate(issue._id || issue.id, {
                statusId: new Types.ObjectId(act.value),
              }).exec();
            } else if (act.type === 'change_priority') {
              await IssueModel.findByIdAndUpdate(issue._id || issue.id, {
                priorityId: new Types.ObjectId(act.value),
              }).exec();
            }
          }
        }
      }
    } catch (err: any) {
      logger.error(`Error executing automation rule runner: ${err.message}`);
    }
  },
};
