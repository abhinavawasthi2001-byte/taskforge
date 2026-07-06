import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIssueComment extends Document<Types.ObjectId> {
  issueId: Types.ObjectId;
  authorId: Types.ObjectId;
  content: string;
  parentId: Types.ObjectId | null;
  isPinned: boolean;
  isResolved: boolean;
  attachments: Types.ObjectId[];
  mentions: Types.ObjectId[];
  emojiReactions: Map<string, string[]>; // emoji name -> array of user IDs
  createdAt: Date;
  updatedAt: Date;
}

const issueCommentSchema = new Schema<IIssueComment>(
  {
    issueId: { type: Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true },
    parentId: { type: Schema.Types.ObjectId, ref: 'IssueComment', default: null, index: true },
    isPinned: { type: Boolean, default: false },
    isResolved: { type: Boolean, default: false },
    attachments: [{ type: Schema.Types.ObjectId, ref: 'IssueAttachment' }],
    mentions: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    emojiReactions: {
      type: Map,
      of: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: {},
    },
  },
  { timestamps: true },
);

export const IssueCommentModel = model<IIssueComment>('IssueComment', issueCommentSchema);
