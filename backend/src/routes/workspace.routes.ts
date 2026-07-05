import { Router } from 'express';

import * as invitationController from '@/controllers/workspaceInvitation.controller';
import * as memberController from '@/controllers/workspaceMember.controller';
import * as workspaceController from '@/controllers/workspace.controller';
import { authenticate } from '@/middlewares/authenticate.middleware';
import { emailRateLimiter } from '@/middlewares/rateLimit.middleware';
import { avatarUpload } from '@/middlewares/upload.middleware';
import { validateBody, validateQuery } from '@/middlewares/validate.middleware';
import {
  requireWorkspaceMember,
  requireWorkspaceMemberViaInvitation,
  requireWorkspacePermission,
  requireWorkspaceRole,
} from '@/middlewares/workspaceAccess.middleware';
import { asyncHandler } from '@/utils/asyncHandler.util';
import {
  createInviteLinkSchema,
  createWorkspaceSchema,
  inviteMembersSchema,
  listInvitationsQuerySchema,
  listMembersQuerySchema,
  listWorkspacesQuerySchema,
  transferOwnershipSchema,
  updateMemberSchema,
  updateWorkspaceSchema,
} from '@/validators/workspace.validators';

const router = Router();

router.use(authenticate);

// ── Workspaces ───────────────────────────────────────────────────────────
router.post(
  '/',
  validateBody(createWorkspaceSchema),
  asyncHandler(workspaceController.createWorkspace),
);
router.get(
  '/',
  validateQuery(listWorkspacesQuerySchema),
  asyncHandler(workspaceController.listWorkspaces),
);

// ── Invitations acted on by the INVITEE (token-based, no workspace membership yet) ──
router.post('/invitations/:token/accept', asyncHandler(invitationController.acceptInvitation));
router.post('/invitations/:token/reject', asyncHandler(invitationController.rejectInvitation));

// ── Invitations acted on by an ADMIN (path has no workspace id — resolved via the invitation itself) ──
router.post(
  '/invitations/:id/resend',
  requireWorkspaceMemberViaInvitation,
  requireWorkspacePermission('member:invite'),
  asyncHandler(invitationController.resendInvitation),
);
router.delete(
  '/invitations/:id',
  requireWorkspaceMemberViaInvitation,
  requireWorkspacePermission('member:invite'),
  asyncHandler(invitationController.cancelInvitation),
);

// ── Join via reusable invite-link token ─────────────────────────────────
router.post('/join/:token', asyncHandler(invitationController.joinViaLink));

// ── Single workspace ─────────────────────────────────────────────────────
router.get('/:id', requireWorkspaceMember, asyncHandler(workspaceController.getWorkspace));
router.patch(
  '/:id',
  requireWorkspaceMember,
  requireWorkspacePermission('workspace:manage'),
  validateBody(updateWorkspaceSchema),
  asyncHandler(workspaceController.updateWorkspace),
);
router.delete(
  '/:id',
  requireWorkspaceMember,
  requireWorkspaceRole('owner'),
  asyncHandler(workspaceController.deleteWorkspace),
);
router.post(
  '/:id/archive',
  requireWorkspaceMember,
  requireWorkspacePermission('workspace:manage'),
  asyncHandler(workspaceController.archiveWorkspace),
);
router.post(
  '/:id/restore',
  requireWorkspaceMember,
  requireWorkspacePermission('workspace:manage'),
  asyncHandler(workspaceController.restoreWorkspace),
);

router.get(
  '/:id/statistics',
  requireWorkspaceMember,
  asyncHandler(workspaceController.getWorkspaceStatistics),
);
router.get(
  '/:id/activity',
  requireWorkspaceMember,
  asyncHandler(workspaceController.getWorkspaceActivity),
);

router.post(
  '/:id/logo',
  requireWorkspaceMember,
  requireWorkspacePermission('workspace:manage'),
  avatarUpload.single('logo'),
  asyncHandler(workspaceController.uploadWorkspaceLogo),
);
router.delete(
  '/:id/logo',
  requireWorkspaceMember,
  requireWorkspacePermission('workspace:manage'),
  asyncHandler(workspaceController.deleteWorkspaceLogo),
);
router.post(
  '/:id/cover',
  requireWorkspaceMember,
  requireWorkspacePermission('workspace:manage'),
  avatarUpload.single('cover'),
  asyncHandler(workspaceController.uploadWorkspaceCover),
);
router.delete(
  '/:id/cover',
  requireWorkspaceMember,
  requireWorkspacePermission('workspace:manage'),
  asyncHandler(workspaceController.deleteWorkspaceCover),
);

// ── Members ───────────────────────────────────────────────────────────────
router.get(
  '/:id/members',
  requireWorkspaceMember,
  validateQuery(listMembersQuerySchema),
  asyncHandler(memberController.listMembers),
);
router.patch(
  '/:id/members/:memberId',
  requireWorkspaceMember,
  requireWorkspacePermission('member:manage'),
  validateBody(updateMemberSchema),
  asyncHandler(memberController.updateMember),
);
router.delete(
  '/:id/members/:memberId',
  requireWorkspaceMember,
  requireWorkspacePermission('member:manage'),
  asyncHandler(memberController.removeMember),
);
router.post(
  '/:id/transfer-ownership',
  requireWorkspaceMember,
  requireWorkspaceRole('owner'),
  validateBody(transferOwnershipSchema),
  asyncHandler(memberController.transferOwnership),
);

// ── Invitations issued FROM a workspace (admin side) ─────────────────────
router.post(
  '/:id/invite',
  requireWorkspaceMember,
  requireWorkspacePermission('member:invite'),
  emailRateLimiter,
  validateBody(inviteMembersSchema),
  asyncHandler(invitationController.inviteMembers),
);
router.get(
  '/:id/invitations',
  requireWorkspaceMember,
  requireWorkspacePermission('member:invite'),
  validateQuery(listInvitationsQuerySchema),
  asyncHandler(invitationController.listInvitations),
);
router.post(
  '/:id/invite-link',
  requireWorkspaceMember,
  requireWorkspacePermission('member:invite'),
  validateBody(createInviteLinkSchema),
  asyncHandler(invitationController.createInviteLink),
);

export default router;
