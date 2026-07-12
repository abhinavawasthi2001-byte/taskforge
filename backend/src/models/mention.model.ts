import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Mention history — one row every time a user is @mentioned (issue
 * description or comment). This exists SEPARATELY from the
 * `comment_mention`/`issue_mention` Notification rows because a
 * notification is deletable/archivable ephemera while "where have I been
 * mentioned" is a durable, queryable record (the spec's "Mention
 * History" and the Inbox's Mentions tab both read from here).
 *
 * Mention ids are extracted SERVER-SIDE from the TipTap document's own
 * mention nodes (`utils/mentionExtractor.util.ts`) — the doc JSON stores
 * the real user id on each node, so this can't false-positive on someone's
 * name merely typed in prose (which the previous frontend text-matching
 * derivation could).
 */
export interface IMention extends Document<Types.ObjectId> {
  mentionedUserId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  projectId: Types.ObjectId;
  issueId: Types.ObjectId;
  commentId: Types.ObjectId | null;
  /** Plaintext context frozen at write time — the issue key + a snippet, for rendering history without N lookups. */
  snippet: string;
  createdAt: Date;
}

const mentionSchema = new Schema<IMention>(
  {
    mentionedUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true },
    commentId: { type: Schema.Types.ObjectId, ref: 'IssueComment', default: null },
    snippet: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

mentionSchema.index({ mentionedUserId: 1, _id: -1 });
mentionSchema.index({ issueId: 1 });

export const MentionModel = model<IMention>('Mention', mentionSchema);
