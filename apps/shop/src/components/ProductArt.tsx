import type { StudioProduct } from '../data/luminaData';

/** 响应实时 --ms-color-* OKLCH 主题令牌的纯矢量产品视觉图（换肤/吸色时商品视觉和谐联动）。 */
export function ProductArt({ variant }: { variant: StudioProduct['artVariant'] }) {
  return (
    <svg viewBox="0 0 320 240" role="img" aria-label={variant}>
      <defs>
        <linearGradient id={`bg-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--ms-color-primary)" stopOpacity="0.24" />
          <stop offset="100%" stopColor="var(--ms-color-accent)" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id={`hi-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--ms-color-primary)" stopOpacity="0.92" />
          <stop offset="100%" stopColor="var(--ms-color-accent)" stopOpacity="0.82" />
        </linearGradient>
      </defs>
      <rect width="320" height="240" fill={`url(#bg-${variant})`} />
      <circle cx="268" cy="42" r="64" fill="var(--ms-color-primary)" opacity="0.14" />
      <circle cx="48" cy="208" r="52" fill="var(--ms-color-accent)" opacity="0.14" />

      {variant === 'synth' && (
        <g>
          <rect
            x="42"
            y="62"
            width="236"
            height="122"
            rx="14"
            fill="var(--ms-color-surface)"
            stroke="var(--ms-color-border-strong)"
            strokeWidth="2"
          />
          <rect
            x="60"
            y="78"
            width="92"
            height="34"
            rx="6"
            fill={`url(#hi-${variant})`}
            opacity="0.9"
          />
          <path
            d="M70 98 Q86 80 102 96 T140 94"
            fill="none"
            stroke="var(--ms-color-on-primary)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {[176, 204, 232, 256].map((cx) => (
            <circle
              key={cx}
              cx={cx}
              cy="95"
              r="9"
              fill="var(--ms-color-surface-raised)"
              stroke="var(--ms-color-primary)"
              strokeWidth="2"
            />
          ))}
          {[60, 84, 108, 132, 156, 180, 204, 228].map((x) => (
            <rect
              key={x}
              x={x}
              y="126"
              width="20"
              height="44"
              rx="4"
              fill="var(--ms-color-bg)"
              stroke="var(--ms-color-border-strong)"
            />
          ))}
        </g>
      )}

      {variant === 'keycap' && (
        <g>
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <rect
                key={`${row}-${col}`}
                x={56 + col * 42}
                y={58 + row * 44}
                width="36"
                height="36"
                rx="8"
                fill={row === 0 && col === 0 ? `url(#hi-${variant})` : 'var(--ms-color-surface)'}
                stroke="var(--ms-color-border-strong)"
                strokeWidth="1.5"
                opacity={0.7 + col * 0.07}
              />
            )),
          )}
        </g>
      )}

      {variant === 'lamp' && (
        <g>
          <path
            d="M84 176 C84 74, 236 74, 236 176"
            fill="none"
            stroke={`url(#hi-${variant})`}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <ellipse
            cx="160"
            cy="178"
            rx="84"
            ry="14"
            fill="var(--ms-color-surface)"
            stroke="var(--ms-color-border-strong)"
            strokeWidth="2"
          />
          <circle cx="160" cy="128" r="26" fill="var(--ms-color-primary)" opacity="0.22" />
        </g>
      )}

      {variant === 'shader' && (
        <g>
          <circle cx="136" cy="118" r="56" fill={`url(#hi-${variant})`} opacity="0.72" />
          <circle cx="188" cy="126" r="48" fill="var(--ms-color-info)" opacity="0.45" />
          <rect
            x="84"
            y="84"
            width="152"
            height="76"
            rx="14"
            fill="var(--ms-color-surface)"
            fillOpacity="0.42"
            stroke="var(--ms-color-border-strong)"
            strokeWidth="1.5"
          />
        </g>
      )}

      {variant === 'dock' && (
        <g>
          <rect
            x="48"
            y="96"
            width="224"
            height="54"
            rx="12"
            fill="var(--ms-color-surface)"
            stroke="var(--ms-color-border-strong)"
            strokeWidth="2"
          />
          {[76, 108, 140, 174, 212].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="116"
              width={idx === 4 ? 32 : 20}
              height="12"
              rx="4"
              fill={idx === 0 ? `url(#hi-${variant})` : 'var(--ms-color-bg)'}
              stroke="var(--ms-color-border-strong)"
            />
          ))}
        </g>
      )}

      {variant === 'palette' && (
        <g>
          {[-18, -6, 6, 18].map((deg, idx) => (
            <rect
              key={deg}
              x="128"
              y="52"
              width="66"
              height="136"
              rx="10"
              transform={`rotate(${deg} 160 176)`}
              fill={idx === 3 ? `url(#hi-${variant})` : 'var(--ms-color-surface)'}
              stroke="var(--ms-color-border-strong)"
              strokeWidth="1.5"
              opacity={0.78 + idx * 0.06}
            />
          ))}
        </g>
      )}

      {variant === 'speaker' && (
        <g>
          {[74, 174].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="50"
                width="74"
                height="138"
                rx="14"
                fill="var(--ms-color-surface)"
                stroke="var(--ms-color-border-strong)"
                strokeWidth="2"
              />
              <circle cx={x + 37} cy="92" r="16" fill={`url(#hi-${variant})`} opacity="0.85" />
              <circle
                cx={x + 37}
                cy="144"
                r="24"
                fill="var(--ms-color-bg)"
                stroke="var(--ms-color-primary)"
                strokeWidth="2.5"
              />
              <circle cx={x + 37} cy="144" r="8" fill="var(--ms-color-primary)" />
            </g>
          ))}
        </g>
      )}

      {variant === 'stand' && (
        <g>
          <rect x="44" y="96" width="232" height="20" rx="6" fill={`url(#hi-${variant})`} />
          <rect
            x="58"
            y="116"
            width="14"
            height="56"
            rx="4"
            fill="var(--ms-color-surface)"
            stroke="var(--ms-color-border-strong)"
          />
          <rect
            x="248"
            y="116"
            width="14"
            height="56"
            rx="4"
            fill="var(--ms-color-surface)"
            stroke="var(--ms-color-border-strong)"
          />
          <rect
            x="92"
            y="138"
            width="136"
            height="34"
            rx="8"
            fill="var(--ms-color-surface)"
            stroke="var(--ms-color-border-strong)"
          />
        </g>
      )}
    </svg>
  );
}
