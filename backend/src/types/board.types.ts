import type { IBoard } from '@/models/board.model';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Attached by `requireBoardAccess` — the fully loaded board document. */
      board?: IBoard;
    }
  }
}
