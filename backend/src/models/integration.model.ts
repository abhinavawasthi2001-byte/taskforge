import { Schema, model, type Document, type Types } from 'mongoose';

export interface IIntegration extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  provider: 'github' | 'slack' | 'gitlab';
  config: Record<string, any>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const integrationSchema = new Schema<IIntegration>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    provider: {
      type: String,
      enum: ['github', 'slack', 'gitlab'],
      required: true,
    },
    config: { type: Schema.Types.Mixed, default: {} },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

integrationSchema.index({ workspaceId: 1, provider: 1 }, { unique: true });

export const IntegrationModel = model<IIntegration>('Integration', integrationSchema);
