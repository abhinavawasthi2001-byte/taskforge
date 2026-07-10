'use client';

import type { NodeViewProps } from '@tiptap/react';
import { NodeViewWrapper } from '@tiptap/react';
import { useRef, useState } from 'react';

const MIN_WIDTH = 80;

/** Drag any corner to resize; aspect ratio is preserved off the image's natural size. */
export function ResizableImageNode({ node, updateAttributes, selected }: NodeViewProps) {
  const { src, alt, title, width } = node.attrs as {
    src: string;
    alt: string | null;
    title: string | null;
    width: number | null;
  };
  const imgRef = useRef<HTMLImageElement>(null);
  const [resizing, setResizing] = useState(false);

  const startResize = (event: React.PointerEvent<HTMLSpanElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const img = imgRef.current;
    if (!img) return;
    const startX = event.clientX;
    const startWidth = img.getBoundingClientRect().width;
    const aspectRatio = img.naturalWidth && img.naturalHeight ? img.naturalHeight / img.naturalWidth : null;
    setResizing(true);

    const onMove = (moveEvent: PointerEvent) => {
      const nextWidth = Math.max(MIN_WIDTH, Math.round(startWidth + (moveEvent.clientX - startX)));
      updateAttributes({
        width: nextWidth,
        height: aspectRatio ? Math.round(nextWidth * aspectRatio) : null,
      });
    };
    const onUp = () => {
      setResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <NodeViewWrapper
      as="span"
      style={{
        display: 'inline-block',
        position: 'relative',
        lineHeight: 0,
        maxWidth: '100%',
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- editor content images are arbitrary-origin (uploads/data URLs), next/image's domain allowlist doesn't fit here. */}
      <img
        ref={imgRef}
        src={src}
        alt={alt ?? ''}
        title={title ?? undefined}
        style={{
          width: width ? `${width}px` : '100%',
          maxWidth: '100%',
          borderRadius: 6,
          display: 'block',
          outline: selected ? '2px solid var(--tf-color-primary)' : 'none',
          outlineOffset: 2,
        }}
        draggable={false}
      />
      {selected && (
        <span
          onPointerDown={startResize}
          style={{
            position: 'absolute',
            right: -4,
            bottom: -4,
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: 'var(--tf-color-primary)',
            border: '2px solid var(--tf-color-bg-surface)',
            cursor: resizing ? 'grabbing' : 'nwse-resize',
            touchAction: 'none',
          }}
        />
      )}
    </NodeViewWrapper>
  );
}
