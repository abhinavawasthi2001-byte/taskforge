import { Types } from 'mongoose';

import { COMMAND_HISTORY_LIMIT_PER_USER } from '@/constants/search.constants';
import type { CommandHistoryEntryDto } from '@/interfaces/search.interface';
import { commandHistoryRepository } from '@/repositories/commandHistory.repository';
import { toCommandHistoryEntryDto } from '@/utils/searchMapper.util';

/**
 * The Command Palette's "Navigate Anywhere / Create Resources / Execute
 * Actions" list is mostly STATIC (nav targets, "Create Issue," ...) and
 * lives entirely on the frontend — there's nothing to look up server-side
 * for "here are the commands that exist." This service's only real job is
 * the part that genuinely needs persistence: remembering which commands a
 * user has actually run, so the palette can rank "Recent"/"Frequent"
 * ahead of the static list. It does NOT execute commands itself — a
 * command's real action (create an issue, navigate, change a status) is
 * either a client-side route change or an already-existing REST call the
 * frontend makes directly; this only logs that the command ran.
 */
export const commandPaletteService = {
  async recordExecution(
    userId: string,
    workspaceId: string,
    commandId: string,
    label: string,
  ): Promise<void> {
    await commandHistoryRepository.record(
      new Types.ObjectId(userId),
      new Types.ObjectId(workspaceId),
      commandId,
      label,
    );
  },

  async listRecent(userId: string, limit = COMMAND_HISTORY_LIMIT_PER_USER): Promise<CommandHistoryEntryDto[]> {
    const rows = await commandHistoryRepository.listForUser(userId, limit);
    return rows.map(toCommandHistoryEntryDto);
  },

  listFrequent(userId: string, limit: number): Promise<{ commandId: string; label: string; count: number }[]> {
    return commandHistoryRepository.listMostFrequent(userId, limit);
  },
};
