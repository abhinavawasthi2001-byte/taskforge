import { notificationRepository } from '@/repositories/notification.repository';
import { notificationPreferenceRepository } from '@/repositories/notificationPreference.repository';
import { userRepository } from '@/repositories/user.repository';
import { emailService } from '@/services/email.service';
import { logger } from '@/utils/logger.util';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const WEEK_MS = 7 * DAY_MS;

/**
 * Daily/weekly digest emails — a periodic sweep, not a distributed job
 * queue. `runDueDigests` scans preference rows whose `digest` frequency
 * is due (lastDigestSentAt older than the window, or never sent), emails
 * the user their unread notifications from that window, and stamps
 * `lastDigestSentAt`. The stamp is what makes the hourly sweep idempotent
 * — a row is only ever "due" once per window regardless of how often the
 * sweep runs, and a missed sweep (server down) simply catches up on the
 * next one rather than dropping a digest.
 *
 * `startDigestScheduler` is a plain hourly setInterval wired in
 * `server.ts` — deliberately not a cron dependency or a separate worker
 * process: single-instance semantics match everything else in this app,
 * and the Redis-ready seam is the same one presence uses (swap the sweep
 * for a queue consumer without touching the digest computation itself).
 * A digest whose user has zero unread notifications is skipped, never
 * sent empty.
 */
async function sendDigestsFor(frequency: 'daily' | 'weekly', windowMs: number): Promise<void> {
  const dueBefore = new Date(Date.now() - windowMs);
  const due = await notificationPreferenceRepository.listDigestDue(frequency, dueBefore);

  for (const preference of due) {
    try {
      const since = preference.lastDigestSentAt ?? new Date(Date.now() - windowMs);
      const unread = await notificationRepository.listUnreadSince(preference.userId, since);
      // Stamp even when empty — otherwise a quiet week re-qualifies the row
      // on every hourly sweep and one eventual notification triggers an
      // instant "digest" that defeats the batching the user asked for.
      await notificationPreferenceRepository.markDigestSent(preference._id);
      if (unread.length === 0) continue;

      const user = await userRepository.findById(preference.userId.toString());
      if (!user) continue;

      await emailService.sendDigestEmail(
        user.email,
        frequency,
        unread.map((row) => ({ title: row.title, body: row.body })),
      );
    } catch (error) {
      logger.error(`Digest send failed for preference ${preference._id.toString()}`, error);
    }
  }
}

export const digestService = {
  async runDueDigests(): Promise<void> {
    await sendDigestsFor('daily', DAY_MS);
    await sendDigestsFor('weekly', WEEK_MS);
  },
};

export function startDigestScheduler(): void {
  setInterval(() => {
    digestService.runDueDigests().catch((error) => logger.error('Digest sweep failed', error));
  }, HOUR_MS).unref(); // .unref() so a pending timer never holds the process open on shutdown.
  logger.info('Digest scheduler started (hourly sweep)');
}
