import type { BoardVisibility } from '@/constants/board.constants';

/** Lightweight board context attached by `requireBoardAccess` and its column/filter-flavored variants — see `middlewares/boardAccess.middleware.ts`. */
export interface RequestBoard {
  id: string;
  projectId: string;
  workspaceId: string;
  ownerId: string;
  visibility: BoardVisibility;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      board?: RequestBoard;
    }
  }
}
