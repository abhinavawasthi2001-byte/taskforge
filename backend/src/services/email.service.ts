import nodemailer, { type Transporter } from 'nodemailer';

import { env } from '@/config/env.config';
import { logger } from '@/utils/logger.util';

interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!env.smtpHost) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPassword } : undefined,
    });
  }

  return transporter;
}

/**
 * Sends via SMTP when configured; in local development (no SMTP_HOST)
 * logs the message so flows remain fully testable — the verification/
 * reset links appear in the server console.
 */
async function sendEmail(message: EmailMessage): Promise<void> {
  const transport = getTransporter();

  if (!transport) {
    logger.info(`[email:dev] To: ${message.to} | Subject: ${message.subject}`);
    logger.info(`[email:dev] Body: ${message.html}`);
    return;
  }

  await transport.sendMail({ from: env.emailFrom, ...message });
}

function actionEmailHtml(
  heading: string,
  body: string,
  actionUrl: string,
  actionLabel: string,
): string {
  return `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;">
      <h2 style="color:#111827;">${heading}</h2>
      <p style="color:#374151;line-height:1.6;">${body}</p>
      <p style="margin:28px 0;">
        <a href="${actionUrl}" style="background:#4f46e5;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;">${actionLabel}</a>
      </p>
      <p style="color:#6b7280;font-size:13px;">If the button doesn't work, copy this link:<br/>${actionUrl}</p>
      <p style="color:#9ca3af;font-size:12px;">If you didn't request this, you can safely ignore this email.</p>
    </div>`;
}

export const emailService = {
  async sendVerificationEmail(to: string, token: string): Promise<void> {
    const url = `${env.clientOrigin}/verify-email?token=${token}`;
    await sendEmail({
      to,
      subject: 'Verify your TaskForge email',
      html: actionEmailHtml(
        'Verify your email',
        `Welcome to TaskForge! Confirm your email address to activate your account. This link expires in ${env.emailVerificationTtlHours} hours.`,
        url,
        'Verify Email',
      ),
    });
  },

  async sendPasswordResetEmail(to: string, token: string): Promise<void> {
    const url = `${env.clientOrigin}/reset-password?token=${token}`;
    await sendEmail({
      to,
      subject: 'Reset your TaskForge password',
      html: actionEmailHtml(
        'Reset your password',
        `We received a request to reset your password. This link expires in ${env.passwordResetTtlMinutes} minutes.`,
        url,
        'Reset Password',
      ),
    });
  },

  async sendWorkspaceInvitationEmail(
    to: string,
    inviterName: string,
    workspaceName: string,
    token: string,
  ): Promise<void> {
    const url = `${env.clientOrigin}/invitations/${token}`;
    await sendEmail({
      to,
      subject: `${inviterName} invited you to join ${workspaceName} on TaskForge`,
      html: actionEmailHtml(
        `Join ${workspaceName}`,
        `${inviterName} invited you to collaborate on <strong>${workspaceName}</strong> in TaskForge. This invitation expires in 7 days.`,
        url,
        'View Invitation',
      ),
    });
  },

  /**
   * Unlike workspace invitations, adding someone to a project is
   * immediate (they're already a workspace member) — this is a
   * best-effort notification, not an invitation the recipient must
   * accept. Callers should `.catch()` this rather than fail the request
   * if delivery fails, same pattern as every other outbound email here.
   */
  async sendAddedToProjectEmail(
    to: string,
    actorName: string,
    projectName: string,
    workspaceId: string,
    projectId: string,
  ): Promise<void> {
    const url = `${env.clientOrigin}/workspaces/${workspaceId}/projects/${projectId}`;
    await sendEmail({
      to,
      subject: `${actorName} added you to ${projectName} on TaskForge`,
      html: actionEmailHtml(
        `You're on ${projectName}`,
        `${actorName} added you to <strong>${projectName}</strong>. You can start collaborating right away.`,
        url,
        'Open Project',
      ),
    });
  },

  /** Best-effort, same pattern as `sendAddedToProjectEmail` — fired from `issue.service.ts` whenever `assigneeId` changes on create/update/bulk-assign. */
  async sendIssueAssignedEmail(
    to: string,
    actorName: string,
    issueKey: string,
    issueTitle: string,
    workspaceId: string,
    projectId: string,
    issueId: string,
  ): Promise<void> {
    const url = `${env.clientOrigin}/workspaces/${workspaceId}/projects/${projectId}/issues/${issueId}`;
    await sendEmail({
      to,
      subject: `${actorName} assigned you ${issueKey} on TaskForge`,
      html: actionEmailHtml(
        `You were assigned ${issueKey}`,
        `${actorName} assigned you <strong>${issueKey} — ${issueTitle}</strong>.`,
        url,
        'View Issue',
      ),
    });
  },

  /** Fired from `issueComment.service.ts` for every `mentionedUserIds` entry on a new comment. */
  async sendMentionedInCommentEmail(
    to: string,
    actorName: string,
    issueKey: string,
    workspaceId: string,
    projectId: string,
    issueId: string,
  ): Promise<void> {
    const url = `${env.clientOrigin}/workspaces/${workspaceId}/projects/${projectId}/issues/${issueId}`;
    await sendEmail({
      to,
      subject: `${actorName} mentioned you on ${issueKey}`,
      html: actionEmailHtml(
        `You were mentioned on ${issueKey}`,
        `${actorName} mentioned you in a comment on <strong>${issueKey}</strong>.`,
        url,
        'View Comment',
      ),
    });
  },

  /**
   * Phase 9's generic notification email — the email channel of
   * `notification.service.ts#dispatch`. One template for every
   * NotificationType because the title/body are already rendered display
   * strings frozen at dispatch time; a per-type template would just
   * re-derive the same sentence.
   */
  async sendNotificationEmail(
    to: string,
    title: string,
    body: string,
    actionUrl: string,
  ): Promise<void> {
    await sendEmail({
      to,
      subject: title,
      html: actionEmailHtml(title, body || title, actionUrl, 'View in TaskForge'),
    });
  },

  /** Phase 9's daily/weekly digest — a plain list of unread notification titles since the last digest, linking to the Notifications page. */
  async sendDigestEmail(
    to: string,
    frequencyLabel: 'daily' | 'weekly',
    items: { title: string; body: string }[],
  ): Promise<void> {
    const url = `${env.clientOrigin}/notifications`;
    const list = items
      .map(
        (item) =>
          `<li style="margin-bottom:8px;"><strong>${item.title}</strong>${item.body ? `<br/><span style="color:#6b7280;">${item.body}</span>` : ''}</li>`,
      )
      .join('');
    await sendEmail({
      to,
      subject: `Your ${frequencyLabel} TaskForge digest — ${items.length} unread notification${items.length === 1 ? '' : 's'}`,
      html: actionEmailHtml(
        `Your ${frequencyLabel} digest`,
        `While you were away:<ul style="padding-left:18px;">${list}</ul>`,
        url,
        'Open Notifications',
      ),
    });
  },

  /** "Notify Watchers" from the spec's Watchers section — fired for every watcher (minus the actor) on a new comment or a status change. */
  async sendWatcherNotificationEmail(
    to: string,
    issueKey: string,
    summary: string,
    workspaceId: string,
    projectId: string,
    issueId: string,
  ): Promise<void> {
    const url = `${env.clientOrigin}/workspaces/${workspaceId}/projects/${projectId}/issues/${issueId}`;
    await sendEmail({
      to,
      subject: `${issueKey}: ${summary}`,
      html: actionEmailHtml(issueKey, summary, url, 'View Issue'),
    });
  },
};
