export const WORKSPACE_VISIBILITIES = ['public', 'private'] as const;
export type WorkspaceVisibility = (typeof WORKSPACE_VISIBILITIES)[number];

export const WORKSPACE_SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'] as const;
export type WorkspaceSize = (typeof WORKSPACE_SIZES)[number];

export const WORKSPACE_INDUSTRIES = [
  'software',
  'finance',
  'healthcare',
  'education',
  'retail',
  'manufacturing',
  'media',
  'government',
  'nonprofit',
  'other',
] as const;
export type WorkspaceIndustry = (typeof WORKSPACE_INDUSTRIES)[number];

export const MEMBER_STATUSES = ['active', 'suspended'] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const INVITATION_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'cancelled',
  'expired',
] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const INVITATION_TTL_DAYS = 7;
export const INVITE_LINK_TTL_DAYS = 30;
