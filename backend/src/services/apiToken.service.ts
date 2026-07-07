import crypto from 'crypto';
import { Types } from 'mongoose';

import { apiTokenRepository } from '@/repositories/apiToken.repository';
import type { IApiToken } from '@/models/apiToken.model';

export const apiTokenService = {
  /**
   * Generates a new API token.
   * Returns token string once (plaintext), saves SHA-256 hash.
   */
  async generateToken(
    userId: string | Types.ObjectId,
    name: string,
    scopes: ('read' | 'write' | 'admin')[],
    ttlDays?: number,
  ): Promise<{ token: string; record: IApiToken }> {
    const rawToken = `tf_pat_${crypto.randomBytes(24).toString('hex')}`;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const expiresAt = ttlDays ? new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000) : null;

    const record = await apiTokenRepository.create({
      userId: new Types.ObjectId(userId),
      name,
      tokenHash,
      scopes,
      expiresAt,
    });

    return { token: rawToken, record };
  },

  async listTokens(userId: string): Promise<IApiToken[]> {
    return apiTokenRepository.findList(userId);
  },

  async revokeToken(id: string): Promise<void> {
    await apiTokenRepository.delete(id);
  },

  /**
   * Validates a raw PAT token against hashes.
   */
  async authenticateToken(rawToken: string): Promise<IApiToken | null> {
    if (!rawToken.startsWith('tf_pat_')) return null;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    return apiTokenRepository.findByHash(tokenHash);
  },
};
