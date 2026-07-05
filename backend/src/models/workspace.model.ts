import { Schema, model, type Document, type Types } from 'mongoose';

import {
  WORKSPACE_INDUSTRIES,
  WORKSPACE_SIZES,
  WORKSPACE_VISIBILITIES,
  type WorkspaceIndustry,
  type WorkspaceSize,
  type WorkspaceVisibility,
} from '@/constants/workspace.constants';

export interface IWorkspace extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  description: string;
  logoUrl: string | null;
  logoStorageKey: string | null;
  coverImageUrl: string | null;
  coverImageStorageKey: string | null;
  timezone: string;
  country: string;
  industry: WorkspaceIndustry;
  size: WorkspaceSize;
  website: string;
  colorTheme: string;
  visibility: WorkspaceVisibility;
  /** Denormalized for fast lookups/uniqueness checks; kept in sync with the WorkspaceMember whose role is 'owner'. */
  ownerId: Types.ObjectId;
  isArchived: boolean;
  archivedAt: Date | null;
  /** Reusable, revocable "invite via link" token — distinct from single-use email invitations. */
  inviteLinkTokenHash: string | null;
  inviteLinkRole: string | null;
  inviteLinkExpiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const workspaceSchema = new Schema<IWorkspace>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 60,
      index: true,
    },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    logoUrl: { type: String, default: null },
    logoStorageKey: { type: String, default: null },
    coverImageUrl: { type: String, default: null },
    coverImageStorageKey: { type: String, default: null },
    timezone: { type: String, default: 'UTC', trim: true, maxlength: 64 },
    country: { type: String, default: '', trim: true, maxlength: 64 },
    industry: { type: String, enum: WORKSPACE_INDUSTRIES, default: 'other' },
    size: { type: String, enum: WORKSPACE_SIZES, default: '1-10' },
    website: { type: String, default: '', trim: true, maxlength: 200 },
    colorTheme: { type: String, default: '#4f46e5', trim: true, maxlength: 20 },
    visibility: { type: String, enum: WORKSPACE_VISIBILITIES, default: 'private' },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    isArchived: { type: Boolean, default: false, index: true },
    archivedAt: { type: Date, default: null },
    inviteLinkTokenHash: { type: String, default: null, index: true, sparse: true },
    inviteLinkRole: { type: String, default: null },
    inviteLinkExpiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const WorkspaceModel = model<IWorkspace>('Workspace', workspaceSchema);
