import crypto from 'crypto';
import { Types } from 'mongoose';

import { webhookRepository } from '@/repositories/webhook.repository';
import type { IWebhook } from '@/models/webhook.model';
import { logger } from '@/utils/logger.util';

export const webhookService = {
  async createWebhook(data: {
    workspaceId: string | Types.ObjectId;
    url: string;
    secretToken: string;
    events: string[];
  }): Promise<IWebhook> {
    return webhookRepository.createWebhook({
      workspaceId: new Types.ObjectId(data.workspaceId),
      url: data.url,
      secretToken: data.secretToken,
      events: data.events,
      isActive: true,
    });
  },

  async listWebhooks(workspaceId: string): Promise<IWebhook[]> {
    return webhookRepository.findWebhooks(workspaceId);
  },

  async deleteWebhook(id: string): Promise<void> {
    await webhookRepository.deleteWebhook(id);
  },

  /**
   * Dispatches outgoing webhook payload to subscribed targets.
   * Signs headers using crypto HMAC-SHA256.
   */
  async dispatchWebhook(workspaceId: string | Types.ObjectId, event: string, payload: any): Promise<void> {
    try {
      const activeTargets = await webhookRepository.findActiveByEvent(workspaceId, event);
      if (activeTargets.length === 0) return;

      const bodyStr = JSON.stringify({ event, timestamp: new Date(), data: payload });

      for (const target of activeTargets) {
        // Calculate HMAC signature
        const signature = crypto
          .createHmac('sha256', target.secretToken)
          .update(bodyStr)
          .digest('hex');

        // Fire post call asynchronously using native fetch
        fetch(target.url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-TaskForge-Event': event,
            'X-TaskForge-Signature': signature,
          },
          body: bodyStr,
          signal: AbortSignal.timeout(5000),
        })
          .then(async (res: Response) => {
            const resText = await res.text();
            await webhookRepository.logDelivery({
              webhookId: target._id,
              event,
              payload,
              responseCode: res.status,
              responseBody: resText.substring(0, 500),
              status: res.ok ? 'success' : 'failure',
            });
          })
          .catch(async (err: any) => {
            logger.warn(`Webhook endpoint delivery failed to URL: ${target.url} - ${err.message}`);
            await webhookRepository.logDelivery({
              webhookId: target._id,
              event,
              payload,
              responseCode: 500,
              responseBody: String(err.message).substring(0, 500),
              status: 'failure',
            });
          });
      }
    } catch (err: any) {
      logger.error(`Webhook dispatcher error: ${err.message}`);
    }
  },
};
