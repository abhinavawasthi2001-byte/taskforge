import { Types } from 'mongoose';

import { UserModel } from '@/models/user.model';
import { mentionRepository } from '@/repositories/mention.repository';
import { notificationService } from '@/services/notification.service';
import { inboxRepository } from '@/repositories/inbox.repository';

export const mentionService = {
  /**
   * Scans text body for `@username` patterns, logs the mentions and raises notifications.
   */
  async parseAndNotifyMentions(data: {
    text: string;
    authorId: string | Types.ObjectId;
    workspaceId: string | Types.ObjectId;
    projectId?: string | Types.ObjectId | null;
    targetType: 'issue' | 'comment';
    targetId: string | Types.ObjectId;
    titleContext: string;
  }): Promise<void> {
    if (!data.text) return;

    // Pattern: matches words starting with @
    const mentionRegex = /@([a-zA-Z0-9_.-]+)/g;
    let match;
    const usernames = new Set<string>();

    while ((match = mentionRegex.exec(data.text)) !== null) {
      usernames.add(match[1]);
    }

    if (usernames.size === 0) return;

    const author = await UserModel.findById(data.authorId).exec();
    const authorName = author ? `${author.firstName} ${author.lastName}` : 'Someone';

    await Promise.all(
      Array.from(usernames).map(async (username) => {
        const user = await UserModel.findOne({ username }).exec();
        if (!user) return;

        // Skip self-mentions
        if (user._id.toString() === data.authorId.toString()) return;

        // Create mention log
        await mentionRepository.create({
          userId: user._id,
          authorId: new Types.ObjectId(data.authorId),
          workspaceId: new Types.ObjectId(data.workspaceId),
          targetType: data.targetType,
          targetId: new Types.ObjectId(data.targetId),
          isRead: false,
        });

        // Trigger notification
        await notificationService.dispatch({
          userId: user._id,
          workspaceId: data.workspaceId,
          projectId: data.projectId,
          title: `Mentioned by ${authorName}`,
          message: `You were mentioned in: "${data.titleContext}"`,
          type: `${data.targetType}:mention`,
          targetType: data.targetType === 'issue' ? 'issue' : 'issue', // redirect to issue page
          targetId: data.targetId,
        });

        // Log into user's inbox
        if (data.targetType === 'issue') {
          await inboxRepository.createOrUpdate({
            userId: user._id,
            workspaceId: data.workspaceId,
            issueId: data.targetId,
            type: 'mention',
          });
        }
      }),
    );
  },
};
