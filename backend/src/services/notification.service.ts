import { Types } from 'mongoose';
import nodemailer from 'nodemailer';

import { type INotification } from '@/models/notification.model';
import { notificationRepository } from '@/repositories/notification.repository';
import { notificationPreferenceRepository } from '@/repositories/notificationPreference.repository';
import { socketService } from '@/socket/socketServer';
import { UserModel } from '@/models/user.model';
import { logger } from '@/utils/logger.util';

// Setup email transport
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.SMTP_PORT || '2525', 10),
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

export const notificationService = {
  /**
   * Dispatches notifications to recipient user checking their NotificationPreferences.
   */
  async dispatch(data: {
    userId: string | Types.ObjectId;
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    title: string;
    message: string;
    type: string;
    targetType: INotification['targetType'];
    targetId: string | Types.ObjectId;
  }): Promise<INotification | null> {
    const userId = data.userId.toString();
    const workspaceId = data.workspaceId.toString();

    // 1. Fetch preferences
    const pref = await notificationPreferenceRepository.getOrCreate(userId, workspaceId);

    // Filter by target preferences (global vs project specific)
    let emailEnabled = pref.globalEmail;
    let inAppEnabled = pref.globalInApp;

    if (data.projectId) {
      const projPref = pref.projectPreferences.find(
        (p) => p.projectId.toString() === data.projectId!.toString(),
      );
      if (projPref) {
        emailEnabled = projPref.email;
        inAppEnabled = projPref.inApp;

        // Custom filtering scopes
        if (projPref.type === 'none') return null;
        if (projPref.type === 'mentions_only' && !data.type.endsWith(':mention')) return null;
        if (projPref.type === 'assigned_only' && !data.type.endsWith(':assigned')) return null;
      }
    }

    let notificationDoc: INotification | null = null;

    // 2. In-App Notification (Always stored if enabled)
    if (inAppEnabled) {
      notificationDoc = await notificationRepository.create({
        userId: new Types.ObjectId(userId),
        workspaceId: new Types.ObjectId(workspaceId),
        projectId: data.projectId ? new Types.ObjectId(data.projectId) : null,
        title: data.title,
        message: data.message,
        type: data.type,
        targetType: data.targetType,
        targetId: new Types.ObjectId(data.targetId),
        isRead: false,
      });

      // Push over WebSocket
      socketService.broadcastToUser(userId, 'notification:new', notificationDoc);
    }

    // 3. Email dispatch
    if (emailEnabled) {
      const user = await UserModel.findById(userId).exec();
      if (user && user.email) {
        const mailOptions = {
          from: `"TaskForge Updates" <noreply@taskforge.com>`,
          to: user.email,
          subject: data.title,
          text: data.message,
          html: `<div style="font-family: sans-serif; padding: 20px;"><h3>${data.title}</h3><p>${data.message}</p></div>`,
        };

        transporter.sendMail(mailOptions).catch((err) => {
          logger.error(`Failed to send notification email to ${user.email}`, err);
        });
      }
    }

    return notificationDoc;
  },
};
