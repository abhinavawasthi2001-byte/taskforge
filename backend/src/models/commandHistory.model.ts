import { Schema, model, type Document, type Types } from 'mongoose';

/**
 * Append-only log of Command Palette executions — powers the palette's
 * "Recent" section for ACTIONS (Create Issue, Change Status, ...) the
 * same way `RecentItem` powers it for navigation. `label` is snapshotted
 * at execution time (same "resolve to a display string at write time"
 * pattern `BoardActivity`/`IssueHistory` already established) so a
 * renamed/deleted target doesn't retroactively corrupt history text.
 * Trimmed to `COMMAND_HISTORY_LIMIT_PER_USER` in the repository.
 */
export interface ICommandHistory extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  workspaceId: Types.ObjectId;
  /** Closed-ish vocabulary in practice (`'create-issue'`, `'open-project'`, ...) but a free string — new commands shouldn't need a schema migration to be logged. */
  commandId: string;
  label: string;
  executedAt: Date;
}

const commandHistorySchema = new Schema<ICommandHistory>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true },
  commandId: { type: String, required: true, trim: true, maxlength: 100 },
  label: { type: String, required: true, trim: true, maxlength: 200 },
  executedAt: { type: Date, required: true },
});

commandHistorySchema.index({ userId: 1, executedAt: -1 });

export const CommandHistoryModel = model<ICommandHistory>('CommandHistory', commandHistorySchema);
