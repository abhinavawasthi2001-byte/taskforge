import { Types } from 'mongoose';

import { AutomationRuleModel, type IAutomationRule } from '@/models/automationRule.model';

export const automationRepository = {
  createRule(data: Partial<IAutomationRule>): Promise<IAutomationRule> {
    return AutomationRuleModel.create(data);
  },

  findRules(workspaceId: Types.ObjectId | string, projectId?: string | null): Promise<IAutomationRule[]> {
    const query: Record<string, any> = { workspaceId };
    if (projectId) {
      query.projectId = new Types.ObjectId(projectId);
    }
    return AutomationRuleModel.find(query).sort({ createdAt: -1 }).exec();
  },

  findRulesByTrigger(
    workspaceId: Types.ObjectId | string,
    trigger: 'issue_created' | 'status_changed' | 'comment_added',
  ): Promise<IAutomationRule[]> {
    return AutomationRuleModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
      trigger,
      isActive: true,
    }).exec();
  },

  updateRule(id: Types.ObjectId | string, updates: Partial<IAutomationRule>): Promise<IAutomationRule | null> {
    return AutomationRuleModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).exec();
  },

  async deleteRule(id: Types.ObjectId | string): Promise<void> {
    await AutomationRuleModel.deleteOne({ _id: id }).exec();
  },
};
