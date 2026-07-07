import { Types, model } from 'mongoose';

import type { IIssue } from '@/models/issue.model';
import { IssueCounterModel } from '@/models/issueCounter.model';
import { ProjectModel } from '@/models/project.model';
import { ProjectStatusModel } from '@/models/projectStatus.model';
import { ProjectPriorityModel } from '@/models/projectPriority.model';
import { ProjectLabelModel } from '@/models/projectLabel.model';
import { IssueAttachmentModel } from '@/models/issueAttachment.model';
import { IssueChecklistModel } from '@/models/issueChecklist.model';
import { issueRepository } from '@/repositories/issue.repository';
import { issueCommentRepository } from '@/repositories/issueComment.repository';
import { issueAttachmentRepository } from '@/repositories/issueAttachment.repository';
import { issueWatcherRepository } from '@/repositories/issueWatcher.repository';
import { issueRelationRepository } from '@/repositories/issueRelation.repository';
import { issueChecklistRepository } from '@/repositories/issueChecklist.repository';
import { issueTimeLogRepository } from '@/repositories/issueTimeLog.repository';
import { issueActivityRepository } from '@/repositories/issueActivity.repository';
import { issueHistoryRepository } from '@/repositories/issueHistory.repository';
import { activityService } from '@/services/activity.service';
import { historyService } from '@/services/history.service';
import { attachmentService } from '@/services/attachment.service';
import { automationService } from '@/services/automation.service';
import { webhookService } from '@/services/webhook.service';
import { ApiError } from '@/utils/ApiError.util';

export const issueService = {
  async createIssue(data: Partial<IIssue>, actorUserId: Types.ObjectId | string): Promise<IIssue> {
    const projectId = data.projectId;
    if (!projectId) {
      throw new ApiError(422, 'projectId is required');
    }

    const project = await ProjectModel.findById(projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    // 1. Resolve Status and Priority if omitted (fall back to project defaults)
    if (!data.statusId) {
      const defaultStatus = await ProjectStatusModel.findOne({ projectId }).sort({ order: 1 }).exec();
      if (!defaultStatus) {
        throw new ApiError(500, 'Project has no workflow statuses defined');
      }
      data.statusId = defaultStatus._id;
    }

    if (!data.priorityId) {
      const defaultPriority = await ProjectPriorityModel.findOne({ projectId }).sort({ order: 1 }).exec();
      if (!defaultPriority) {
        throw new ApiError(500, 'Project has no priorities defined');
      }
      data.priorityId = defaultPriority._id;
    }

    // 2. Increment sequential ID atomically
    const counter = await IssueCounterModel.findOneAndUpdate(
      { projectId },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    ).exec();

    const seqNumber = counter.seq;
    const issueKey = `${project.key.toUpperCase()}-${seqNumber}`;

    // 3. Create issue document
    const issue = await issueRepository.create({
      ...data,
      workspaceId: project.workspaceId,
      key: issueKey,
      number: seqNumber,
      reporterId: new Types.ObjectId(actorUserId),
    });

    // 4. Update label usage counts
    if (issue.labels && issue.labels.length > 0) {
      await ProjectLabelModel.updateMany({ _id: { $in: issue.labels } }, { $inc: { usageCount: 1 } }).exec();
    }

    // 5. Log activity
    await activityService.logActivity(
      issue._id,
      project.workspaceId,
      projectId,
      actorUserId,
      'issue.created',
      { key: issue.key, title: issue.title },
    );

    // Trigger automation & webhooks
    automationService.triggerAutomation(project.workspaceId.toString(), 'issue_created', issue).catch(() => {});
    webhookService.dispatchWebhook(project.workspaceId.toString(), 'issue.created', issue).catch(() => {});

    return issue;
  },

  async updateIssue(
    id: Types.ObjectId | string,
    update: Partial<IIssue>,
    actorUserId: Types.ObjectId | string,
  ): Promise<IIssue> {
    const issue = await issueRepository.findById(id);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    const oldDoc = issue.toObject();

    // Check if status changed and requires completedAt updates
    if (update.statusId && update.statusId.toString() !== issue.statusId.toString()) {
      const status = await ProjectStatusModel.findById(update.statusId);
      if (status) {
        if (status.category === 'done') {
          update.completedAt = new Date();
        } else {
          update.completedAt = null;
        }
      }
    }

    // Apply updates
    const updatedIssue = await issueRepository.updateById(id, update);
    if (!updatedIssue) {
      throw new ApiError(500, 'Failed to update issue');
    }

    // Update label usage counts if labels updated
    if (update.labels) {
      const oldLabels = (issue.labels || []).map((l) => l.toString());
      const newLabels = (update.labels || []).map((l) => l.toString());

      const added = newLabels.filter((l) => !oldLabels.includes(l));
      const removed = oldLabels.filter((l) => !newLabels.includes(l));

      if (added.length > 0) {
        await ProjectLabelModel.updateMany({ _id: { $in: added } }, { $inc: { usageCount: 1 } }).exec();
      }
      if (removed.length > 0) {
        await ProjectLabelModel.updateMany({ _id: { $in: removed } }, { $inc: { usageCount: -1 } }).exec();
      }
    }

    // Resolve labels for history logging
    const labelsResolver = async (field: string, val: any): Promise<string | null> => {
      if (!val) return 'Unassigned';
      if (field === 'statusId') {
        const s = await ProjectStatusModel.findById(val);
        return s ? s.name : null;
      }
      if (field === 'priorityId') {
        const p = await ProjectPriorityModel.findById(val);
        return p ? p.name : null;
      }
      if (field === 'assigneeId') {
        const User = model('User');
        const u = await User.findById(val);
        return u ? `${u.firstName} ${u.lastName}` : null;
      }
      return null;
    };

    // Log changes to history
    await historyService.logChanges(id, actorUserId, oldDoc, updatedIssue.toObject(), labelsResolver);

    // Log activity
    await activityService.logActivity(id, issue.workspaceId, issue.projectId, actorUserId, 'issue.updated', {
      fields: Object.keys(update),
    });

    // Trigger automation & webhooks
    if (update.statusId) {
      automationService.triggerAutomation(issue.workspaceId.toString(), 'status_changed', updatedIssue).catch(() => {});
    }
    webhookService.dispatchWebhook(issue.workspaceId.toString(), 'issue.updated', updatedIssue).catch(() => {});

    return updatedIssue;
  },

  async deleteIssue(id: Types.ObjectId | string, actorUserId: Types.ObjectId | string): Promise<void> {
    const issue = await issueRepository.findById(id);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    // Decrement label usage counts
    if (issue.labels && issue.labels.length > 0) {
      await ProjectLabelModel.updateMany({ _id: { $in: issue.labels } }, { $inc: { usageCount: -1 } }).exec();
    }

    // Delete associated files from disk
    const attachments = await issueAttachmentRepository.listForIssue(id);
    for (const attachment of attachments) {
      await attachmentService.deleteAttachment(attachment._id, actorUserId);
    }

    // Delete comment, checklist, watcher, history, activity, relation records
    await issueCommentRepository.deleteByIssueId(id);
    await issueWatcherRepository.deleteByIssueId(id);
    await issueRelationRepository.deleteByIssueId(id);
    await issueChecklistRepository.deleteByIssueId(id);
    await issueTimeLogRepository.deleteByIssueId(id);
    await issueActivityRepository.deleteByIssueId(id);
    await issueHistoryRepository.deleteByIssueId(id);

    // Delete issue
    await issueRepository.deleteById(id);
  },

  async archiveIssue(id: Types.ObjectId | string, actorUserId: Types.ObjectId | string): Promise<IIssue> {
    const issue = await this.updateIssue(id, { isArchived: true } as any, actorUserId);
    await activityService.logActivity(id, issue.workspaceId, issue.projectId, actorUserId, 'issue.archived');
    return issue;
  },

  async restoreIssue(id: Types.ObjectId | string, actorUserId: Types.ObjectId | string): Promise<IIssue> {
    const issue = await this.updateIssue(id, { isArchived: false } as any, actorUserId);
    await activityService.logActivity(id, issue.workspaceId, issue.projectId, actorUserId, 'issue.restored');
    return issue;
  },

  async duplicateIssue(id: Types.ObjectId | string, actorUserId: Types.ObjectId | string): Promise<IIssue> {
    const issue = await issueRepository.findById(id);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    const duplicatedData: Partial<IIssue> = {
      projectId: issue.projectId,
      title: `${issue.title} (Copy)`,
      description: issue.description,
      issueType: issue.issueType,
      priorityId: issue.priorityId,
      statusId: issue.statusId,
      storyPoints: issue.storyPoints,
      originalEstimate: issue.originalEstimate,
      remainingEstimate: issue.originalEstimate, // Reset remaining to original estimate
      environment: issue.environment,
      version: issue.version,
      fixVersion: issue.fixVersion,
      severity: issue.severity,
      reproducibility: issue.reproducibility,
      customFields: issue.customFields,
      labels: issue.labels,
    };

    return this.createIssue(duplicatedData, actorUserId);
  },

  async moveIssue(
    id: Types.ObjectId | string,
    targetProjectId: Types.ObjectId | string,
    actorUserId: Types.ObjectId | string,
  ): Promise<IIssue> {
    const issue = await issueRepository.findById(id);
    if (!issue) {
      throw new ApiError(404, 'Issue not found');
    }

    if (issue.projectId.toString() === targetProjectId.toString()) {
      throw new ApiError(400, 'Issue is already in the target project');
    }

    const targetProject = await ProjectModel.findById(targetProjectId);
    if (!targetProject) {
      throw new ApiError(404, 'Target project not found');
    }

    if (issue.workspaceId.toString() !== targetProject.workspaceId.toString()) {
      throw new ApiError(400, 'Cannot move issue to a project in a different workspace');
    }

    // 1. Map Custom Status to Target Project (by name, or fall back to default)
    const currentStatus = await ProjectStatusModel.findById(issue.statusId);
    const targetStatuses = await ProjectStatusModel.find({ projectId: targetProjectId }).sort({ order: 1 });
    let mappedStatusId = targetStatuses[0]._id;
    if (currentStatus) {
      const match = targetStatuses.find((s) => s.name.toLowerCase() === currentStatus.name.toLowerCase());
      if (match) mappedStatusId = match._id;
    }

    // 2. Map Custom Priority (by name, or fall back to default)
    const currentPriority = await ProjectPriorityModel.findById(issue.priorityId);
    const targetPriorities = await ProjectPriorityModel.find({ projectId: targetProjectId }).sort({ order: 1 });
    let mappedPriorityId = targetPriorities[0]._id;
    if (currentPriority) {
      const match = targetPriorities.find((p) => p.name.toLowerCase() === currentPriority.name.toLowerCase());
      if (match) mappedPriorityId = match._id;
    }

    // 3. Map Project Labels (by name, ignore if not found)
    const currentLabels = await ProjectLabelModel.find({ _id: { $in: issue.labels } });
    const targetLabels = await ProjectLabelModel.find({ projectId: targetProjectId });
    const mappedLabels: Types.ObjectId[] = [];
    for (const cl of currentLabels) {
      const match = targetLabels.find((tl) => tl.name.toLowerCase() === cl.name.toLowerCase());
      if (match) mappedLabels.push(match._id);
    }

    // Decrement label usage counts in old project
    if (issue.labels && issue.labels.length > 0) {
      await ProjectLabelModel.updateMany({ _id: { $in: issue.labels } }, { $inc: { usageCount: -1 } }).exec();
    }
    // Increment label usage counts in target project
    if (mappedLabels.length > 0) {
      await ProjectLabelModel.updateMany({ _id: { $in: mappedLabels } }, { $inc: { usageCount: 1 } }).exec();
    }

    // 4. Generate new key atomically in the target project
    const counter = await IssueCounterModel.findOneAndUpdate(
      { projectId: targetProjectId },
      { $inc: { seq: 1 } },
      { new: true, upsert: true },
    ).exec();

    const newKey = `${targetProject.key.toUpperCase()}-${counter.seq}`;

    // 5. Apply move updates
    const oldKey = issue.key;
    const oldProjectId = issue.projectId;

    const updated = await issueRepository.updateById(id, {
      projectId: targetProject._id,
      key: newKey,
      number: counter.seq,
      statusId: mappedStatusId,
      priorityId: mappedPriorityId,
      labels: mappedLabels,
      sprintId: null, // Clear sprint and epic, as they are project-scoped
      epicId: null,
    });

    if (!updated) {
      throw new ApiError(500, 'Move operation failed');
    }

    // Log Activity on BOTH project timelines
    await activityService.logActivity(id, issue.workspaceId, oldProjectId, actorUserId, 'issue.moved_out', {
      key: oldKey,
      targetProjectId: targetProject._id,
      targetProjectName: targetProject.name,
    });

    await activityService.logActivity(id, issue.workspaceId, targetProjectId, actorUserId, 'issue.moved_in', {
      key: newKey,
      sourceProjectId: oldProjectId,
      sourceKey: oldKey,
    });

    return updated;
  },

  async mergeIssues(
    targetIssueId: Types.ObjectId | string,
    sourceIssueId: Types.ObjectId | string,
    actorUserId: Types.ObjectId | string,
  ): Promise<IIssue> {
    const target = await issueRepository.findById(targetIssueId);
    const source = await issueRepository.findById(sourceIssueId);
    if (!target || !source) {
      throw new ApiError(404, 'One or both issues not found');
    }

    if (target._id.toString() === source._id.toString()) {
      throw new ApiError(400, 'Cannot merge an issue into itself');
    }

    // 1. Move comments from source to target
    await issueCommentRepository.updateById(source._id, { issueId: target._id } as any);

    // 2. Move attachments
    await IssueAttachmentModel.updateMany({ issueId: source._id }, { issueId: target._id }).exec();

    // 3. Move checklists
    await IssueChecklistModel.updateMany({ issueId: source._id }, { issueId: target._id }).exec();

    // 4. Create blocks/duplicate relation link
    await issueRelationRepository.create({
      issueId: source._id,
      relatedIssueId: target._id,
      type: 'duplicate',
    });

    // 5. Update source status to "Cancelled" or duplicate
    const sourceStatuses = await ProjectStatusModel.find({ projectId: source.projectId });
    const doneStatus = sourceStatuses.find((s) => s.category === 'done') || sourceStatuses[0];
    await this.updateIssue(
      source._id,
      {
        statusId: doneStatus._id,
        title: `[MERGED] ${source.title}`,
        description: `Merged into ${target.key}.\n\n${source.description}`,
      } as any,
      actorUserId,
    );

    // 6. Log activities
    await activityService.logActivity(
      target._id,
      target.workspaceId,
      target.projectId,
      actorUserId,
      'issue.merged_from',
      {
        mergedIssueKey: source.key,
        mergedIssueTitle: source.title,
      },
    );

    await activityService.logActivity(
      source._id,
      source.workspaceId,
      source.projectId,
      actorUserId,
      'issue.merged_to',
      {
        targetKey: target.key,
      },
    );

    return target;
  },
};
