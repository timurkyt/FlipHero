import { useEffect, useState } from 'react';
import type { OpponentDef, UpgradeId } from '../game/types';

export function FlipHeroLogo({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 112"
      className={className}
      role="img"
      aria-label="Flip Hero"
      fill="none"
    >
      <defs>
        <linearGradient id="fhGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff0a6" />
          <stop offset="48%" stopColor="#ffb347" />
          <stop offset="100%" stopColor="#e86f24" />
        </linearGradient>
        <linearGradient id="fhChrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#c4d3f7" />
          <stop offset="100%" stopColor="#5e72ad" />
        </linearGradient>
        <radialGradient id="fhBall" cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="35%" stopColor="#dce8ff" />
          <stop offset="78%" stopColor="#6c7ca8" />
          <stop offset="100%" stopColor="#263052" />
        </radialGradient>
        <filter id="fhGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#ffb347" floodOpacity="0.28" />
        </filter>
      </defs>

      {/* Stylized flipper wings & arc framing the ball */}
      <path
        d="M28 84 L128 96 L138 88 L42 74 Z"
        fill="#2de3e8"
        fillOpacity="0.9"
      />
      <path
        d="M332 84 L232 96 L222 88 L318 74 Z"
        fill="#2de3e8"
        fillOpacity="0.9"
      />
      <circle cx="38" cy="79" r="5" fill="#e5383b" />
      <circle cx="322" cy="79" r="5" fill="#e5383b" />

      {/* Center steel pinball emblem */}
      <circle cx="180" cy="91" r="11" fill="url(#fhBall)" stroke="#2de3e8" strokeWidth="1.5" />
      <ellipse cx="176" cy="87" rx="3.4" ry="2" fill="#ffffff" fillOpacity="0.85" />

      {/* Speed accent lines */}
      <line x1="146" y1="91" x2="164" y2="91" stroke="#ffb347" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="196" y1="91" x2="214" y2="91" stroke="#ffb347" strokeWidth="2.5" strokeLinecap="round" />

      {/* Main wordmark */}
      <text
        x="180"
        y="62"
        textAnchor="middle"
        fontFamily='"Barlow Condensed", sans-serif'
        fontWeight="800"
        fontSize="74"
        letterSpacing="3"
        fill="url(#fhChrome)"
        stroke="#080b18"
        strokeWidth="6"
        paintOrder="stroke fill"
      >
        FLIP{' '}
        <tspan fill="url(#fhGold)" filter="url(#fhGlow)">
          HERO
        </tspan>
      </text>
    </svg>
  );
}

// Pixel-art opponent sprites: 16 rows of 8 chars, mirrored to 16 wide at render.
// `k` is not in any palette and falls back to SPRITE_FALLBACK (dark outline).
const SPRITE_FALLBACK = '#0b0a1c';

const OPPONENT_SPRITES: Record<string, { pal: Record<string, string>; rows: string[] }> = {
  neon: {
    pal: { a: '#2de3e8', b: '#3b4a8c', c: '#27315f', w: '#e8ffff' },
    rows: [
      '.......k',
      '......ka',
      '.......k',
      '..kkkkkk',
      '..kbbbbb',
      '..kbkkkk',
      '.kkbkwak',
      'kakbkaak',
      'kakbkkkk',
      '.kkbkkaa',
      '..kbkkkk',
      '..kbbbbb',
      '..kkkkkk',
      '...kccca',
      '..kccccc',
      '..kkkkkk',
    ],
  },
  punk: {
    pal: { a: '#ff7a3a', g: '#8fd14f', d: '#4f8a3c', w: '#fff3c4' },
    rows: [
      '.......k',
      '......ka',
      '.....kaa',
      '.....kaa',
      '....kkaa',
      'k..kggga',
      'kkkggggg',
      'kdkgkkgg',
      'kddgkwkg',
      '.kdgkkgg',
      '..kggggg',
      '..kgkkkk',
      '..kgkwkw',
      '...kgkkk',
      '....kddd',
      '...kkkkk',
    ],
  },
  baron: {
    pal: { s: '#c9d2ee', d: '#7b85ad', h: '#2a2448', r: '#e5383b' },
    rows: [
      '....kkkk',
      '....khhh',
      '....khhh',
      '....khhh',
      '....krrr',
      '..kkkkkk',
      '...kssss',
      '..kssssk',
      '..kskkks',
      '..kskrks',
      '..kssssk',
      '..kdsssk',
      '...kdsss',
      '...kskks',
      '....kddd',
      '.....kkk',
    ],
  },
  witch: {
    pal: { h: '#6a3fa0', a: '#ffb347', f: '#7fd8b0', e: '#ffe14d', r: '#c2477e' },
    rows: [
      '.......k',
      '......kh',
      '.....khh',
      '.....khh',
      '....khhh',
      '....kaaa',
      'kkkkkhhh',
      'khhhhhhh',
      '.kkkkkkk',
      '..krkfff',
      '..krkeek',
      '.krrkfff',
      '.krrkfkk',
      '.krr.kff',
      '.krkhhkk',
      '..kkhhhh',
    ],
  },
  boss: {
    pal: { y: '#ffe14d', a: '#c98a2b', s: '#4b4478', r: '#ff4252' },
    rows: [
      '.......k',
      '.k....ky',
      'kyk..kyy',
      'kyykkyyy',
      'kyyyyyyr',
      'kaaaaaaa',
      'kkkkkkkk',
      '.kssssss',
      'kakskkks',
      'kakskrrk',
      'kakssskk',
      '.kksssss',
      '..kskyky',
      '..kskkkk',
      '...ksssa',
      '....kkkk',
    ],
  },
};

function PixelSprite({ id }: { id: string }) {
  const { pal, rows } = OPPONENT_SPRITES[id] ?? OPPONENT_SPRITES.boss;
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="h-[88%] w-[88%]"
      aria-hidden="true"
    >
      {rows.flatMap((row, y) =>
        [...row, ...[...row].reverse()].map((ch, x) =>
          ch === '.' ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={pal[ch] ?? SPRITE_FALLBACK}
            />
          ),
        ),
      )}
    </svg>
  );
}

export function OpponentPortrait({
  opponent,
  hitFlashSeq,
  size = 96,
}: {
  opponent: OpponentDef;
  hitFlashSeq: number;
  size?: number;
}) {
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (hitFlashSeq === 0) return;
    setShaking(true);
    const id = window.setTimeout(() => setShaking(false), 260);
    return () => window.clearTimeout(id);
  }, [hitFlashSeq]);

  return (
    <div
      className={`relative flex items-center justify-center rounded-xl border border-[#2d396b] bg-[#090d20] ${
        shaking ? 'animate-opp-shake' : 'animate-opp-float'
      }`}
      style={{
        width: size,
        height: size,
        boxShadow: shaking
          ? `0 0 26px ${opponent.accent}88, inset 0 0 18px ${opponent.accent}44`
          : `0 8px 24px rgba(0,0,0,0.45), inset 0 0 20px ${opponent.accent}1f`,
      }}
    >
      <PixelSprite id={opponent.id} />

      {shaking && (
        <div className="pointer-events-none absolute inset-0 rounded-xl bg-white/30 transition-opacity duration-150" />
      )}
    </div>
  );
}

export function UpgradeIcon({ id, color, className = 'h-6 w-6' }: { id: UpgradeId; color: string; className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      {id === 'base' && (
        <>
          <circle cx="14" cy="14" r="10" stroke={color} strokeWidth="2.2" />
          <path d="M14 9v10M9 14h10" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {id === 'mult' && (
        <>
          <rect x="4" y="4" width="20" height="20" rx="5" stroke={color} strokeWidth="2.2" />
          <path d="M10 10l8 8M18 10l-8 8" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {id === 'crit' && (
        <path
          d="M15.5 3L6 15.5h7L12 25l10-13h-7l.5-9z"
          fill={color}
          fillOpacity="0.22"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {id === 'ball' && (
        <>
          <circle cx="14" cy="14" r="9.5" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="2.2" />
          <ellipse cx="11" cy="10.5" rx="3" ry="1.8" fill={color} />
        </>
      )}
      {id === 'flipper' && (
        <>
          <path
            d="M4 17l17-6a3 3 0 112 5.6L6 22a3 3 0 11-2-5z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="6.5" cy="19.2" r="2" fill="#e5383b" />
        </>
      )}
      {id === 'gravity' && (
        <>
          <path d="M14 5v14M8.5 13.5L14 19l5.5-5.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 23h16" stroke={color} strokeWidth="2.2" strokeDasharray="3 3" />
        </>
      )}
      {id === 'score_bumper' && (
        <>
          <circle cx="14" cy="14" r="10.5" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.4" />
          <circle cx="14" cy="14" r="5" stroke={color} strokeWidth="2" />
        </>
      )}
      {id === 'mult_bumper' && (
        <>
          <circle cx="14" cy="14" r="10.5" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.4" />
          <path d="M11 11l6 6M17 11l-6 6" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {id === 'crit_bumper' && (
        <>
          <circle cx="14" cy="14" r="10.5" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.4" />
          <path
            d="M15 7l-5 7.5h4L13 21l5.5-8H14l1-6z"
            fill={color}
          />
        </>
      )}
      {id === 'boost_pad' && (
        <>
          <rect x="4" y="4" width="20" height="20" rx="5" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="2" />
          <path d="M9 17l5-5 5 5M9 12.5l5-5 5 5" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {id === 'warp_tube' && (
        <>
          <circle cx="14" cy="14" r="10" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.2" />
          <path d="M14 7.5a6.5 6.5 0 11-5.6 9.8" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="14" cy="14" r="2.8" fill="#ffffff" />
        </>
      )}
    </svg>
  );
}

export function CoinIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#ffb347" stroke="#fff0a6" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="6.4" stroke="#b36818" strokeWidth="1.4" />
      <path d="M12 8.2v7.6M9.6 10.6c0-1 1.1-1.6 2.4-1.6s2.4.6 2.4 1.6-1 1.4-2.4 1.5-2.4.5-2.4 1.6 1.1 1.5 2.4 1.5 2.4-.6 2.4-1.5" stroke="#5e3208" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}