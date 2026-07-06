import { useEffect } from 'react';

interface ShortcutHandlers {
  onCreate?: () => void;
  onEditDescription?: () => void;
  onEditPriority?: () => void;
  onEditStatus?: () => void;
  onEditAssignee?: () => void;
  onEscape?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if the active element is an input, textarea or contenteditable element
      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        const isEditable = activeEl.getAttribute('contenteditable') === 'true';
        if (tagName === 'input' || tagName === 'textarea' || isEditable) {
          return;
        }
      }

      switch (e.key.toLowerCase()) {
        case 'c':
          if (handlers.onCreate) {
            e.preventDefault();
            handlers.onCreate();
          }
          break;
        case 'e':
          if (handlers.onEditDescription) {
            e.preventDefault();
            handlers.onEditDescription();
          }
          break;
        case 'p':
          if (handlers.onEditPriority) {
            e.preventDefault();
            handlers.onEditPriority();
          }
          break;
        case 's':
          if (handlers.onEditStatus) {
            e.preventDefault();
            handlers.onEditStatus();
          }
          break;
        case 'a':
          if (handlers.onEditAssignee) {
            e.preventDefault();
            handlers.onEditAssignee();
          }
          break;
        case 'escape':
          if (handlers.onEscape) {
            e.preventDefault();
            handlers.onEscape();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handlers, enabled]);
}
