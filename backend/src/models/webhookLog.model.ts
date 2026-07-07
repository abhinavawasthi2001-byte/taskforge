import { Schema, model, type Document, type Types } from 'mongoose';

export interface IWebhookLog extends Document<Types.ObjectId> {
  webhookId: Types.ObjectId;
  event: string;
  payload: Record<string, any>;
  responseCode: number | null;
  responseBody: string | null;
  status: 'success' | 'failure';
  createdAt: Date;
}

const webhookLogSchema = new Schema<IWebhookLog>(
  {
    webhookId: { type: Schema.Types.ObjectId, ref: 'Webhook', required: true, index: true },
    event: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    responseCode: { type: Number, default: null },
    responseBody: { type: String, default: null },
    status: { type: String, enum: ['success', 'failure'], required: true, index: true },
  },
  { timestamps: true }
);

export const WebhookLogModel = model<IWebhookLog>('WebhookLog', webhookLogSchema);
