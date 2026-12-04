import site from '@/content/site.json';

const { bg, ink, accent, line } = site.theme;

export interface BrandMarkProps {
  /** Edge of the square image, in px. */
  size: number;
  /** Rounded corners for the tile (favicons) or none (apple icon, the OS rounds it). */
  rounded?: boolean;
}

/**
 * Núcleo mark for favicons and the apple icon: a phone outline that one orange
 * piece is snapping into, with a loose piece still outside. Built for next/og.
 */
export function BrandMark({ size, rounded = true }: BrandMarkProps) {
  const u = size / 32;
  const tiny = size < 48;
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        background: bg,
        borderRadius: rounded ? 7 * u : 0,
      }}
    >
      {/* phone */}
      <div
        style={{
          width: 15 * u,
          height: 24 * u,
          display: 'flex',
          flexWrap: 'wrap',
          alignContent: 'flex-start',
          gap: 1 * u,
          padding: 2 * u,
          border: `${tiny ? Math.max(1.5, 1.75 * u) : 1.5 * u}px solid ${ink}`,
          borderRadius: 4 * u,
          marginLeft: -3 * u,
        }}
      >
        {tiny ? (
          <div style={{ width: '100%', height: 7 * u, marginTop: 5 * u, background: accent, borderRadius: 1.5 * u }} />
        ) : (
          [accent, line, line, accent, line, line].map((c, i) => (
            <div key={i} style={{ width: 3.5 * u, height: 3.5 * u, background: c, borderRadius: 0.8 * u }} />
          ))
        )}
      </div>
      {/* loose piece, about to click in */}
      <div
        style={{
          position: 'absolute',
          right: 4.5 * u,
          top: 6 * u,
          width: 6 * u,
          height: 6 * u,
          background: accent,
          borderRadius: 1.5 * u,
          transform: 'rotate(18deg)',
        }}
      />
    </div>
  );
}
