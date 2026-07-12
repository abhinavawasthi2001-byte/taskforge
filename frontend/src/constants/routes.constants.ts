/**
 * Single source of truth for internal navigation paths.
 * Components should reference `ROUTES.*` instead of hardcoding path strings.
 *
 * Routes beyond DASHBOARD are declared now so the Sidebar's navigation
 * structure is complete, but most don't have a page yet — they're built
 * out page-by-page in later phases (Issues, Projects, Boards, Sprints, ...).
 */
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  VERIFY_EMAIL: '/verify-email',
  UNAUTHORIZED: '/unauthorized',
  PROFILE: '/settings/profile',
  SESSIONS: '/settings/sessions',
  DASHBOARD: '/dashboard',
  ISSUES: '/issues',
  PROJECTS: '/projects',
  BOARDS: '/boards',
  SPRINTS: '/sprints',
  REPORTS: '/reports',
  CALENDAR: '/calendar',
  DOCUMENTS: '/documents',
  USERS: '/users',
  SETTINGS: '/settings',
  INTEGRATIONS: '/settings/integrations',
  CUSTOM_FIELDS: '/settings/custom-fields',
  WORKFLOWS: '/settings/workflows',
  NOTIFICATIONS: '/notifications',
  INBOX: '/inbox',
  ACTIVITY: '/activity',
  NOTIFICATION_SETTINGS: '/settings/notifications',
  WORKSPACES: '/workspaces',
  WORKSPACE_CREATE: '/workspaces/new',
  /** Below: routes that take a dynamic segment, so they're builder functions rather than plain strings. */
  workspaceDashboard: (id: string) => `/workspaces/${id}`,
  /** Phase 9 — workspace announcements (Team Communication). */
  workspaceAnnouncements: (id: string) => `/workspaces/${id}/announcements`,
  workspaceMembers: (id: string) => `/workspaces/${id}/members`,
  workspaceInvitations: (id: string) => `/workspaces/${id}/invitations`,
  workspaceSettings: (id: string) => `/workspaces/${id}/settings`,
  invitationAccept: (token: string) => `/invitations/${token}`,
  workspaceJoin: (token: string) => `/join/${token}`,
  /** Projects are scoped to a workspace (Phase 4): Workspace → Projects → Selected Project. */
  workspaceProjects: (workspaceId: string) => `/workspaces/${workspaceId}/projects`,
  projectCreate: (workspaceId: string) => `/workspaces/${workspaceId}/projects/new`,
  projectDashboard: (workspaceId: string, projectId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}`,
  projectMembers: (workspaceId: string, projectId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/members`,
  projectSettings: (workspaceId: string, projectId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/settings`,
  /**
   * Issues (Phase 5) come in two scopes: every issue across a workspace
   * (the primary nav's "Issues" link — "My Issues" style, matching how
   * `ROUTES.ISSUES` used to be a flat placeholder) and every issue within
   * one selected project (the project's own "Issues" tab, one level
   * below `projectDashboard` in the Workspace → Projects → Selected
   * Project hierarchy).
   */
  workspaceIssues: (workspaceId: string) => `/workspaces/${workspaceId}/issues`,
  projectIssues: (workspaceId: string, projectId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/issues`,
  issueCreate: (workspaceId: string, projectId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/issues/new`,
  issueDetail: (workspaceId: string, projectId: string, issueId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/issues/${issueId}`,
  /** Boards (Phase 6) are project-scoped, one level below `projectDashboard` — same hierarchy shape as Issues. */
  projectBoards: (workspaceId: string, projectId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards`,
  projectBoard: (workspaceId: string, projectId: string, boardId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}`,
  projectBoardBacklog: (workspaceId: string, projectId: string, boardId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/backlog`,
  projectBoardDashboard: (workspaceId: string, projectId: string, boardId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/dashboard`,
  projectBoardSettings: (workspaceId: string, projectId: string, boardId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/settings`,
  projectBoardActivity: (workspaceId: string, projectId: string, boardId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/activity`,
  /**
   * Sprints (Phase 7) are scoped to a BOARD, one level below Boards — the
   * backend's `Sprint.boardId` is required (Board → Backlog → Sprint), so
   * unlike Releases/Versions there's no project-wide sprint list; you pick
   * a board first (exactly like Backlog/Dashboard/Activity above), then
   * see that board's own sprints.
   */
  projectBoardSprints: (workspaceId: string, projectId: string, boardId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/sprints`,
  projectBoardSprint: (workspaceId: string, projectId: string, boardId: string, sprintId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/sprints/${sprintId}`,
  projectBoardSprintPlanning: (
    workspaceId: string,
    projectId: string,
    boardId: string,
    sprintId: string,
  ) => `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/sprints/${sprintId}/planning`,
  projectBoardSprintDashboard: (
    workspaceId: string,
    projectId: string,
    boardId: string,
    sprintId: string,
  ) => `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/sprints/${sprintId}/dashboard`,
  projectBoardSprintRetrospective: (
    workspaceId: string,
    projectId: string,
    boardId: string,
    sprintId: string,
  ) =>
    `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/sprints/${sprintId}/retrospective`,
  projectBoardSprintStandup: (
    workspaceId: string,
    projectId: string,
    boardId: string,
    sprintId: string,
  ) => `/workspaces/${workspaceId}/projects/${projectId}/boards/${boardId}/sprints/${sprintId}/standup`,
  /** Releases/Versions (Phase 7) are project-scoped, not board-scoped — a release ships work from across every board in the project. Versions live inside Project Settings instead of a page of their own (see `settings` page's "Versions" tab). */
  projectReleases: (workspaceId: string, projectId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/releases`,
  projectRelease: (workspaceId: string, projectId: string, releaseId: string) =>
    `/workspaces/${workspaceId}/projects/${projectId}/releases/${releaseId}`,
  /**
   * Phase 8 — Advanced Search (Query Language + visual Query Builder) and
   * Saved Views/Searches are ONE page with tabs, not two routes; Pinned
   * Items are a second tab on the Favorites page for the same reason.
   * "Quick Actions" from the spec's own page list has no route of its
   * own — it's the Command Palette's (Cmd/Ctrl+K) built-in section, not
   * a separate page to navigate to.
   */
  workspaceSearch: (workspaceId: string) => `/workspaces/${workspaceId}/search`,
  workspaceFavorites: (workspaceId: string) => `/workspaces/${workspaceId}/favorites`,
  workspaceRecentActivity: (workspaceId: string) => `/workspaces/${workspaceId}/recent`,
} as const;
