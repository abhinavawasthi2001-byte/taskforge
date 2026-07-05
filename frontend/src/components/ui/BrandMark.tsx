'use client';

interface BrandMarkProps {
  size?: number;
}

/** The "T" square logo mark — used in the sidebar, auth pages, and loading screens. */
export function BrandMark({ size = 32 }: BrandMarkProps) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.25),
        background: 'var(--tf-color-primary)',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: Math.round(size * 0.5),
        flexShrink: 0,
      }}
    >
      T
    </div>
  );
}
