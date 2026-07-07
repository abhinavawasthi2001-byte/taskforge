import { Schema, model, type Document, type Types } from 'mongoose';

export interface IWebhook extends Document<Types.ObjectId> {
  workspaceId: Types.ObjectId;
  url: string;
  secretToken: string;
  events: string[]; // e.g. ['issue.created', 'issue.updated']
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const webhookSchema = new Schema<IWebhook>(
  {
    workspaceId: { type: Schema.Types.ObjectId, ref: 'Workspace', required: true, index: true },
    url: { type: String, required: true, trim: true },
    secretToken: { type: String, required: true },
    events: [{ type: String, required: true }],
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const WebhookModel = model<IWebhook>('Webhook', webhookSchema);
