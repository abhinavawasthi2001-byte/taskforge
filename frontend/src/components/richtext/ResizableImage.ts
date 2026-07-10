import TiptapImage from '@tiptap/extension-image';
import { ReactNodeViewRenderer } from '@tiptap/react';

import { ResizableImageNode } from '@/components/richtext/ResizableImageNode';

/**
 * Base `Image` extension has no resize support — this adds a persisted
 * `width`/`height` attribute pair (rendered as inline `style`, so it round-trips
 * through `generateHTML` for the read-only `RichTextContent` renderer too)
 * plus a NodeView with a drag handle for the editable side.
 */
export const ResizableImage = TiptapImage.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => {
          const value = element.style.width || element.getAttribute('width');
          return value ? parseInt(value, 10) : null;
        },
        renderHTML: (attributes) => (attributes.width ? { style: `width: ${attributes.width}px` } : {}),
      },
      height: {
        default: null,
        parseHTML: (element) => {
          const value = element.style.height || element.getAttribute('height');
          return value ? parseInt(value, 10) : null;
        },
        renderHTML: () => ({}),
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageNode);
  },
});
