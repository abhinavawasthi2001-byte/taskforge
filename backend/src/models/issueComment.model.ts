import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * `reactions` is embedded (one row per emoji, with the list of users who
 * reacted) rather than a separate model — the spec has no dedicated
 * "IssueReaction" model, and reactions are always read/written as a
 * whole alongside their comment, never queried independently.
 */
interface CommentReaction {
  emoji: string;
  userIds: Types.ObjectId[];
}

export interface IIssueComment extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  authorId: Types.ObjectId;
  /** Nested replies — one level deep by convention (the UI flattens deeper replies visually), but the schema itself doesn't cap depth. */
  parentCommentId: Types.ObjectId | null;
  /** TipTap ProseMirror JSON document. */
  body: Record<string, unknown>;
  bodyText: string;
  mentionedUserIds: Types.ObjectId[];
  attachmentIds: Types.ObjectId[];
  reactions: CommentReaction[];
  isPinned: boolean;
  isResolved: boolean;
  resolvedBy: Types.ObjectId | null;
  resolvedAt: Date | null;
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const issueCommentSchema = new Schema<IIssueComment>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    parentCommentId: {
      type: Schema.Types.ObjectId,
      ref: 'IssueComment',
      default: null,
      index: true,
    },
    body: { type: Schema.Types.Mixed, required: true },
    bodyText: { type: String, default: '', maxlength: 10_000 },
    mentionedUserIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
    attachmentIds: { type: [Schema.Types.ObjectId], ref: 'IssueAttachment', default: [] },
    reactions: {
      type: [
        {
          emoji: { type: String, required: true },
          userIds: { type: [Schema.Types.ObjectId], ref: 'User', default: [] },
        },
      ],
      default: [],
    },
    isPinned: { type: Boolean, default: false },
    isResolved: { type: Boolean, default: false },
    resolvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    isEdited: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Powers the issue's comment thread, newest-first.
issueCommentSchema.index({ issueId: 1, _id: -1 });
// Added in Phase 8 — see project.model.ts's identical comment on why this sits alongside, not instead of, the current regex-based search.
issueCommentSchema.index({ bodyText: 'text' });

export const IssueCommentModel = model<IIssueComment>('IssueComment', issueCommentSchema);
