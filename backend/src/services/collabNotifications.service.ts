import { Types } from 'mongoose';

import { env } from '@/config/env.config';
import type { IProject } from '@/models/project.model';
import type { IRelease } from '@/models/release.model';
import type { ISprint } from '@/models/sprint.model';
import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { userRepository } from '@/repositories/user.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';
import { activityFeedService } from '@/services/activityFeed.service';
import { notificationService } from '@/services/notification.service';
import { logger } from '@/utils/logger.util';

/**
 * Phase 9 notification/activity emissions for the non-Issue domains
 * (sprints, releases, members, invitations, board/project/workspace
 * updates) — the sibling of `issueNotifications.service.ts`, keeping each
 * touch inside a Phase 3–7 service down to one line. All best-effort,
 * all preference-gated by the dispatcher.
 */

async function resolveActorName(actorUserId: string): Promise<string> {
  const actor = await userRepository.findById(actorUserId);
  return actor ? `${actor.firstName} ${actor.lastName}` : 'Someone';
}

/** Workspace owner + admins — the "people responsible for this workspace" audience for member join/leave events. */
async function workspaceManagerIds(workspaceId: string): Promise<string[]> {
  const members = await workspaceMemberRepository.listAllForWorkspaceWithUsers(workspaceId);
  return members
    .filter((member) => member.role === 'owner' || member.role === 'admin')
    .map((member) => member.user._id.toString());
}

export const collabNotificationsService = {
  async onSprintTransition(
    sprint: ISprint,
    actorUserId: string,
    kind: 'started' | 'completed',
  ): Promise<void> {
    try {
      const actorName = await resolveActorName(actorUserId);
      await activityFeedService.log({
        workspaceId: sprint.workspaceId,
        projectId: sprint.projectId,
        actorUserId: new Types.ObjectId(actorUserId),
        action: kind === 'started' ? 'sprint.started' : 'sprint.completed',
        metadata: { sprintName: sprint.name },
      });

      const memberIds = await projectMemberRepository.listUserIdsForProject(sprint.projectId);
      await notificationService.dispatch({
        recipientIds: memberIds,
        actorUserId,
        type: kind === 'started' ? 'sprint_started' : 'sprint_completed',
        title: `${actorName} ${kind} sprint “${sprint.name}”`,
        body: '',
        workspaceId: sprint.workspaceId.toString(),
        projectId: sprint.projectId.toString(),
        entityType: 'sprint',
        entityId: sprint._id.toString(),
        emailUrl: `${env.clientOrigin}/workspaces/${sprint.workspaceId.toString()}/projects/${sprint.projectId.toString()}/boards/${sprint.boardId.toString()}/sprints/${sprint._id.toString()}`,
      });
    } catch (error) {
      logger.error('Sprint transition notifications failed', error);
    }
  },

  /** Replaces Phase 4's direct `sendAddedToProjectEmail` — the added user now gets the full preference-gated channel set, and the feed gains a member.added row. */
  async onProjectMemberAdded(
    project: IProject,
    targetUserId: string,
    actorUserId: string,
  ): Promise<void> {
    try {
      const actorName = await resolveActorName(actorUserId);
      await activityFeedService.log({
        workspaceId: project.workspaceId,
        projectId: project._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'member.added',
        metadata: { projectName: project.name, targetUserId },
      });

      await notificationService.dispatch({
        recipientIds: [targetUserId],
        actorUserId,
        type: 'project_added',
        title: `${actorName} added you to ${project.name}`,
        body: '',
        workspaceId: project.workspaceId.toString(),
        projectId: project._id.toString(),
        entityType: 'project',
        entityId: project._id.toString(),
        emailUrl: `${env.clientOrigin}/workspaces/${project.workspaceId.toString()}/projects/${project._id.toString()}`,
      });
    } catch (error) {
      logger.error('Project member-added notifications failed', error);
    }
  },

  async onProjectMemberRemoved(
    project: IProject,
    targetUserId: string,
    actorUserId: string,
  ): Promise<void> {
    try {
      await activityFeedService.log({
        workspaceId: project.workspaceId,
        projectId: project._id,
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'member.removed',
        metadata: { projectName: project.name, targetUserId },
      });

      // Only notify the affected user when someone ELSE removed them —
      // leaving on your own initiative isn't news to you.
      if (targetUserId !== actorUserId) {
        const actorName = await resolveActorName(actorUserId);
        await notificationService.dispatch({
          recipientIds: [targetUserId],
          actorUserId,
          type: 'member_left',
          title: `${actorName} removed you from ${project.name}`,
          body: '',
          workspaceId: project.workspaceId.toString(),
          projectId: project._id.toString(),
          entityType: 'project',
          entityId: project._id.toString(),
        });
      }
    } catch (error) {
      logger.error('Project member-removed notifications failed', error);
    }
  },

  /** Fired when an invitation is accepted or an invite link is redeemed — the workspace's owner/admins learn a member arrived. */
  async onWorkspaceMemberJoined(workspaceId: string, joinedUserId: string): Promise<void> {
    try {
      const joinedName = await resolveActorName(joinedUserId);
      await activityFeedService.log({
        workspaceId: new Types.ObjectId(workspaceId),
        actorUserId: new Types.ObjectId(joinedUserId),
        action: 'member.added',
        metadata: { targetUserId: joinedUserId, joined: true },
      });

      const managers = await workspaceManagerIds(workspaceId);
      await notificationService.dispatch({
        recipientIds: managers,
        actorUserId: joinedUserId,
        type: 'member_joined',
        title: `${joinedName} joined the workspace`,
        body: '',
        workspaceId,
        entityType: 'workspace',
        entityId: workspaceId,
      });
    } catch (error) {
      logger.error('Workspace member-joined notifications failed', error);
    }
  },

  async onWorkspaceMemberLeft(
    workspaceId: string,
    targetUserId: string,
    actorUserId: string,
  ): Promise<void> {
    try {
      await activityFeedService.log({
        workspaceId: new Types.ObjectId(workspaceId),
        actorUserId: new Types.ObjectId(actorUserId),
        action: 'member.removed',
        metadata: { targetUserId },
      });

      const targetName = await resolveActorName(targetUserId);
      const managers = (await workspaceManagerIds(workspaceId)).filter(
        (id) => id !== targetUserId,
      );
      await notificationService.dispatch({
        recipientIds: managers,
        actorUserId,
        type: 'member_left',
        title: `${targetName} left the workspace`,
        body: '',
        workspaceId,
        entityType: 'workspace',
        entityId: workspaceId,
      });
    } catch (error) {
      logger.error('Workspace member-left notifications failed', error);
    }
  },

  /** In-app companion to the existing invitation EMAIL — fires only when the invited address already belongs to a TaskForge account (a brand-new address has no inbox to notify). */
  async onWorkspaceInvitationCreated(
    invitedEmail: string,
    workspaceId: string,
    workspaceName: string,
    actorUserId: string,
  ): Promise<void> {
    try {
      const invitee = await userRepository.findByEmail(invitedEmail);
      if (!invitee) return;

      const actorName = await resolveActorName(actorUserId);
      await notificationService.dispatch({
        recipientIds: [invitee._id.toString()],
        actorUserId,
        type: 'workspace_invitation',
        title: `${actorName} invited you to join ${workspaceName}`,
        body: 'Open your invitations to accept or decline.',
        workspaceId,
        entityType: 'workspace',
        entityId: workspaceId,
      });
    } catch (error) {
      logger.error('Workspace invitation notification failed', error);
    }
  },

  async onReleasePublished(release: IRelease, actorUserId: string): Promise<void> {
    try {
      const actorName = await resolveActorName(actorUserId);
      const memberIds = await projectMemberRepository.listUserIdsForProject(release.projectId);
      await notificationService.dispatch({
        recipientIds: memberIds,
        actorUserId,
        type: 'release_published',
        title: `${actorName} published ${release.name} (${release.version})`,
        body: '',
        workspaceId: release.workspaceId.toString(),
        projectId: release.projectId.toString(),
        entityType: 'release',
        entityId: release._id.toString(),
        emailUrl: `${env.clientOrigin}/workspaces/${release.workspaceId.toString()}/projects/${release.projectId.toString()}/releases/${release._id.toString()}`,
      });
    } catch (error) {
      logger.error('Release published notifications failed', error);
    }
  },

  /** Feed-only rows (no notification fan-out — structural edits are feed-worthy, not inbox-worthy). */
  async onBoardUpdated(
    workspaceId: Types.ObjectId,
    projectId: Types.ObjectId,
    actorUserId: string,
    boardName: string,
  ): Promise<void> {
    await activityFeedService.log({
      workspaceId,
      projectId,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'board.updated',
      metadata: { boardName },
    });
  },

  async onProjectUpdated(project: IProject, actorUserId: string): Promise<void> {
    await activityFeedService.log({
      workspaceId: project.workspaceId,
      projectId: project._id,
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'project.updated',
      metadata: { projectName: project.name },
    });
  },

  async onWorkspaceUpdated(workspaceId: string, actorUserId: string): Promise<void> {
    await activityFeedService.log({
      workspaceId: new Types.ObjectId(workspaceId),
      actorUserId: new Types.ObjectId(actorUserId),
      action: 'workspace.updated',
      metadata: {},
    });
  },
};
