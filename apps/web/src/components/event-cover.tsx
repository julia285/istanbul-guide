// Own illustrated covers, one per event category. Event images from other
// sites (posters) are not ours to copy, so every event gets a cover drawn
// here instead — same look everywhere, and nothing to license.
type Palette = { bg: string; fg: string; accent: string };

const PALETTES: Record<string, Palette> = {
  concerts: { bg: "#ffd9e4", fg: "#111111", accent: "#e0245e" },
  nightlife: { bg: "#111111", fg: "#ffffff", accent: "#e0245e" },
  festivals: { bg: "#fff0b8", fg: "#111111", accent: "#e0245e" },
  exhibitions: { bg: "#e4dcff", fg: "#111111", accent: "#e0245e" },
  theater: { bg: "#e0245e", fg: "#ffffff", accent: "#111111" },
  comedy: { bg: "#d4f5e4", fg: "#111111", accent: "#e0245e" },
  workshops: { bg: "#d6ecff", fg: "#111111", accent: "#e0245e" },
  markets: { bg: "#fff0b8", fg: "#111111", accent: "#111111" },
  default: { bg: "#f4f4f4", fg: "#111111", accent: "#e0245e" },
};

function Motif({ category, p }: { category: string; p: Palette }) {
  switch (category) {
    case "concerts":
      // sound bars
      return (
        <g fill={p.fg}>
          {[18, 40, 28, 62, 44, 76, 34, 56, 24, 46, 20].map((h, i) => (
            <rect
              key={i}
              x={20 + i * 16}
              y={90 - h / 2}
              width="8"
              height={h}
              rx="4"
              opacity={i === 5 ? 1 : 0.55}
            />
          ))}
          <circle cx="164" cy="30" r="10" fill={p.accent} />
        </g>
      );
    case "nightlife":
      // disco ball and light beams
      return (
        <g>
          <path d="M100 0 L40 120 H160 Z" fill={p.fg} opacity="0.07" />
          <circle cx="100" cy="62" r="30" fill={p.accent} />
          <g stroke={p.bg} strokeWidth="1.5" opacity="0.6" fill="none">
            <ellipse cx="100" cy="62" rx="30" ry="12" />
            <ellipse cx="100" cy="62" rx="12" ry="30" />
            <line x1="70" y1="62" x2="130" y2="62" />
          </g>
          <line
            x1="100"
            y1="0"
            x2="100"
            y2="32"
            stroke={p.fg}
            strokeWidth="2"
          />
        </g>
      );
    case "festivals":
      // bunting
      return (
        <g>
          <path
            d="M0 24 Q100 70 200 24"
            stroke={p.fg}
            strokeWidth="2"
            fill="none"
          />
          {[22, 50, 78, 106, 134, 162].map((x, i) => (
            <path
              key={x}
              d={`M${x} ${34 + Math.sin((x / 200) * Math.PI) * 18} l12 4 l-6 20 z`}
              fill={i % 2 ? p.accent : p.fg}
            />
          ))}
          <circle cx="160" cy="98" r="14" fill={p.accent} opacity="0.85" />
        </g>
      );
    case "exhibitions":
      // frames on a wall
      return (
        <g>
          <rect
            x="34"
            y="28"
            width="62"
            height="76"
            fill="none"
            stroke={p.fg}
            strokeWidth="3"
          />
          <rect
            x="44"
            y="38"
            width="42"
            height="56"
            fill={p.accent}
            opacity="0.85"
          />
          <rect
            x="112"
            y="46"
            width="54"
            height="42"
            fill="none"
            stroke={p.fg}
            strokeWidth="3"
          />
          <circle cx="139" cy="67" r="12" fill={p.fg} opacity="0.55" />
        </g>
      );
    case "theater":
      // curtains and spotlight
      return (
        <g>
          <path d="M0 0 H70 Q40 60 60 120 H0 Z" fill={p.fg} opacity="0.25" />
          <path
            d="M200 0 H130 Q160 60 140 120 H200 Z"
            fill={p.fg}
            opacity="0.25"
          />
          <path d="M100 0 L72 120 H128 Z" fill={p.accent} opacity="0.25" />
          <circle cx="100" cy="86" r="14" fill={p.accent} />
        </g>
      );
    case "comedy":
      return (
        <g fill={p.fg}>
          <circle cx="100" cy="60" r="32" fill={p.accent} />
          <circle cx="88" cy="52" r="4" fill={p.bg} />
          <circle cx="112" cy="52" r="4" fill={p.bg} />
          <path
            d="M82 68 Q100 90 118 68"
            stroke={p.bg}
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      );
    default:
      return (
        <g>
          <circle cx="70" cy="64" r="30" fill={p.accent} opacity="0.9" />
          <circle cx="116" cy="56" r="22" fill={p.fg} opacity="0.5" />
          <circle cx="146" cy="84" r="12" fill={p.fg} opacity="0.8" />
        </g>
      );
  }
}

export function EventCover({
  category,
  className = "",
}: {
  category?: string | null;
  className?: string;
}) {
  const key = category && category in PALETTES ? category : "default";
  const p = PALETTES[key] ?? PALETTES.default!;
  return (
    <div
      className={`overflow-hidden ${className}`}
      style={{ backgroundColor: p.bg }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 120"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <Motif category={key} p={p} />
      </svg>
    </div>
  );
}
