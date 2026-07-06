import { Schema, model, type Document, type Types } from 'mongoose';

export interface ICommandHistory extends Document<Types.ObjectId> {
  userId: Types.ObjectId;
  command: string;
  runAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const commandHistorySchema = new Schema<ICommandHistory>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    command: { type: String, required: true, trim: true, maxlength: 200 },
    runAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const CommandHistoryModel = model<ICommandHistory>('CommandHistory', commandHistorySchema);
