import { boardRepository } from '@/repositories/board.repository';
import { issueRepository } from '@/repositories/issue.repository';
import { projectRepository } from '@/repositories/project.repository';
import { releaseRepository } from '@/repositories/release.repository';
import { savedSearchRepository } from '@/repositories/savedSearch.repository';
import { sprintRepository } from '@/repositories/sprint.repository';

/**
 * `route` carries just enough ids for the frontend to build a real link
 * (`ROUTES.issueDetail(workspaceId, projectId, id)`, etc.) WITHOUT a
 * second round-trip — a Favorites/Pinned/Recently-Viewed row that can't
 * be clicked through to its target isn't a very useful row. Optional
 * because not every entity type needs every field (a Project's route
 * only needs `workspaceId`).
 */
export interface EntitySummary {
  title: string;
  subtitle: string;
  route: {
    workspaceId: string;
    projectId?: string;
    boardId?: string;
  };
}

/**
 * One place that knows how to turn `{entityType, entityId}` into
 * "a title, a subtitle, and enough routing context" — shared by
 * `favorite.service.ts`, `pinnedItem.service.ts`, and
 * `recentItem.service.ts` so a Favorites row, a Pinned row, and a
 * Recently-Viewed row all describe (and link to) the same issue
 * identically instead of three near-duplicate hydration functions
 * drifting apart over time. Returns `null` when the target no longer
 * exists (deleted since it was favorited/pinned/viewed) — callers render
 * that as a "stale" row rather than erroring the whole list out.
 */
export async function resolveEntitySummary(
  entityType: string,
  entityId: string,
): Promise<EntitySummary | null> {
  switch (entityType) {
    case 'issue': {
      const issue = await issueRepository.findById(entityId);
      if (!issue) return null;
      const project = await projectRepository.findById(issue.projectId);
      return {
        title: issue.title,
        subtitle: project ? `${issue.key} · ${project.name}` : issue.key,
        route: { workspaceId: issue.workspaceId.toString(), projectId: issue.projectId.toString() },
      };
    }
    case 'sprint': {
      const sprint = await sprintRepository.findById(entityId);
      if (!sprint) return null;
      return {
        title: sprint.name,
        subtitle: sprint.status,
        route: {
          workspaceId: sprint.workspaceId.toString(),
          projectId: sprint.projectId.toString(),
          boardId: sprint.boardId.toString(),
        },
      };
    }
    case 'savedSearch': {
      const savedSearch = await savedSearchRepository.findById(entityId);
      if (!savedSearch) return null;
      return {
        title: savedSearch.name,
        subtitle: savedSearch.queryString,
        route: { workspaceId: savedSearch.workspaceId.toString() },
      };
    }
    case 'project': {
      const project = await projectRepository.findById(entityId);
      if (!project) return null;
      return {
        title: project.name,
        subtitle: project.key,
        route: { workspaceId: project.workspaceId.toString() },
      };
    }
    case 'board': {
      const board = await boardRepository.findById(entityId);
      if (!board) return null;
      return {
        title: board.name,
        subtitle: board.type,
        route: { workspaceId: board.workspaceId.toString(), projectId: board.projectId.toString() },
      };
    }
    case 'release': {
      const release = await releaseRepository.findById(entityId);
      if (!release) return null;
      return {
        title: release.name,
        subtitle: release.version,
        route: { workspaceId: release.workspaceId.toString(), projectId: release.projectId.toString() },
      };
    }
    default:
      return null;
  }
}
