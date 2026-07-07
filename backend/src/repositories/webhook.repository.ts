import { Types } from 'mongoose';

import { WebhookModel, type IWebhook } from '@/models/webhook.model';
import { WebhookLogModel, type IWebhookLog } from '@/models/webhookLog.model';

export const webhookRepository = {
  createWebhook(data: Partial<IWebhook>): Promise<IWebhook> {
    return WebhookModel.create(data);
  },

  findWebhooks(workspaceId: Types.ObjectId | string): Promise<IWebhook[]> {
    return WebhookModel.find({ workspaceId }).sort({ createdAt: -1 }).exec();
  },

  findActiveByEvent(workspaceId: Types.ObjectId | string, event: string): Promise<IWebhook[]> {
    return WebhookModel.find({
      workspaceId: new Types.ObjectId(workspaceId),
      events: event,
      isActive: true,
    }).exec();
  },

  updateWebhook(id: Types.ObjectId | string, updates: Partial<IWebhook>): Promise<IWebhook | null> {
    return WebhookModel.findByIdAndUpdate(id, { $set: updates }, { new: true }).exec();
  },

  async deleteWebhook(id: Types.ObjectId | string): Promise<void> {
    await WebhookModel.deleteOne({ _id: id }).exec();
    await WebhookLogModel.deleteMany({ webhookId: id }).exec();
  },

  // Logs delivery tracker
  async logDelivery(data: Partial<IWebhookLog>): Promise<IWebhookLog> {
    return WebhookLogModel.create(data);
  },

  async getLogs(webhookId: string): Promise<IWebhookLog[]> {
    return WebhookLogModel.find({ webhookId: new Types.ObjectId(webhookId) })
      .sort({ createdAt: -1 })
      .limit(100)
      .exec();
  },
};
