import { Types } from 'mongoose';

import { projectMemberRepository } from '@/repositories/projectMember.repository';
import { projectRepository } from '@/repositories/project.repository';
import { workspaceMemberRepository } from '@/repositories/workspaceMember.repository';

/**
 * Resolves "what is this user actually allowed to see" — the ONE place
 * every Phase 8 search/query feature calls before touching another
 * domain's collection, so the visibility rule lives in exactly one spot
 * rather than being re-derived per endpoint. Replicates
 * `projectAccess.middleware.ts#requireProjectAccess`'s exact rule
 * (private needs an explicit active membership; public/internal are
 * visible to any active workspace member) as a query-scope resolver
 * instead of a per-request guard — see docs/phase-8-search.md.
 */
export const searchScopeService = {
  /** Every workspace id the user is an active (non-suspended) member of. */
  async resolveWorkspaceIds(userId: string): Promise<Types.ObjectId[]> {
    const memberships = await workspaceMemberRepository.listForUser(userId);
    return memberships.filter((m) => m.status !== 'suspended').map((m) => m.workspaceId);
  },

  /** Every project id visible to the user within ONE workspace. */
  async resolveVisibleProjectIds(userId: string, workspaceId: string): Promise<Types.ObjectId[]> {
    const memberships = await projectMemberRepository.listForUserInWorkspace(userId, workspaceId);
    const memberProjectIds = memberships
      .filter((m) => m.status !== 'suspended')
      .map((m) => m.projectId);
    return projectRepository.listVisibleProjectIds(workspaceId, memberProjectIds);
  },

  /** Every project id visible to the user ACROSS every workspace they belong to — used by Global Search, which has no single workspace to scope to. */
  async resolveVisibleProjectIdsAcrossWorkspaces(userId: string): Promise<{
    workspaceIds: Types.ObjectId[];
    projectIds: Types.ObjectId[];
  }> {
    const workspaceIds = await this.resolveWorkspaceIds(userId);
    const projectIdsPerWorkspace = await Promise.all(
      workspaceIds.map((workspaceId) => this.resolveVisibleProjectIds(userId, workspaceId.toString())),
    );
    return { workspaceIds, projectIds: projectIdsPerWorkspace.flat() };
  },
};
