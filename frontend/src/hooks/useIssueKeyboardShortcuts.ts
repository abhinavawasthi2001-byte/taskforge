import { useEffect } from 'react';

interface IssueKeyboardShortcutHandlers {
  onEdit?: () => void;
  onAssign?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
}

/** The spec's per-issue shortcuts: E → Edit, A → Assign, D → Duplicate, Delete → Delete. Ignored while typing in an input/textarea/contentEditable (the rich-text editor) so "d" doesn't hijack normal typing. */
export function useIssueKeyboardShortcuts({
  onEdit,
  onAssign,
  onDuplicate,
  onDelete,
}: IssueKeyboardShortcutHandlers): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (isTyping || event.metaKey || event.ctrlKey || event.altKey) return;

      switch (event.key.toLowerCase()) {
        case 'e':
          onEdit?.();
          break;
        case 'a':
          onAssign?.();
          break;
        case 'd':
          onDuplicate?.();
          break;
        case 'delete':
        case 'backspace':
          onDelete?.();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEdit, onAssign, onDuplicate, onDelete]);
}
