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
      <svg viewBox="0 0 96 96" className="h-[88%] w-[88%]" aria-hidden="true">
        {opponent.id === 'neon' && (
          <g>
            <circle cx="48" cy="48" r="38" fill="#111a3b" stroke="#2de3e8" strokeWidth="2.5" />
            <path d="M24 62 Q48 80 72 62 L68 78 Q48 88 28 78 Z" fill="#1f2d61" />
            {/* Helmet */}
            <path d="M22 48 C22 24 74 24 74 48 L70 58 L26 58 Z" fill="#233066" stroke="#2de3e8" strokeWidth="2" />
            {/* Glowing visor */}
            <rect x="27" y="40" width="42" height="12" rx="6" fill="#2de3e8" />
            <rect x="31" y="42" width="16" height="4" rx="2" fill="#e8ffff" fillOpacity="0.85" />
            {/* Headphones */}
            <rect x="15" y="40" width="8" height="20" rx="3" fill="#ffb347" />
            <rect x="73" y="40" width="8" height="20" rx="3" fill="#ffb347" />
            {/* Smirk */}
            <path d="M40 65 Q49 71 58 63" stroke="#e8ecff" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          </g>
        )}

        {opponent.id === 'punk' && (
          <g>
            <circle cx="48" cy="48" r="38" fill="#171936" stroke="#ff7a3a" strokeWidth="2.5" />
            {/* Antenna */}
            <line x1="48" y1="16" x2="48" y2="27" stroke="#ffb347" strokeWidth="3" strokeLinecap="round" />
            <circle cx="48" cy="14" r="4.5" fill="#2de3e8" />
            {/* Bot head */}
            <rect x="24" y="28" width="48" height="42" rx="10" fill="#242e5c" stroke="#ff7a3a" strokeWidth="2.5" />
            {/* Screen face */}
            <rect x="30" y="36" width="36" height="24" rx="4" fill="#090c1c" />
            {/* Pixel eyes */}
            <rect x="36" y="42" width="8" height="8" fill="#2de3e8" />
            <rect x="52" y="42" width="8" height="8" fill="#2de3e8" />
            {/* Jagged grin */}
            <path d="M36 55 L42 52 L48 56 L54 52 L60 55" stroke="#ffb347" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            {/* Jaw bolts */}
            <circle cx="29" cy="64" r="2.2" fill="#8b96c4" />
            <circle cx="67" cy="64" r="2.2" fill="#8b96c4" />
          </g>
        )}

        {opponent.id === 'baron' && (
          <g>
            <circle cx="48" cy="48" r="38" fill="#1c1429" stroke="#e5383b" strokeWidth="2.5" />
            {/* Horns / crest */}
            <path d="M26 30 L20 14 L38 25 Z" fill="#ffb347" />
            <path d="M70 30 L76 14 L58 25 Z" fill="#ffb347" />
            {/* Mask */}
            <path d="M24 34 L48 22 L72 34 L66 68 L48 78 L30 68 Z" fill="#2a2d4f" stroke="#e5383b" strokeWidth="2.5" />
            {/* Slit glowing eyes */}
            <polygon points="32,44 45,48 33,51" fill="#e5383b" />
            <polygon points="64,44 51,48 63,51" fill="#e5383b" />
            {/* Chrome grill */}
            <rect x="36" y="58" width="24" height="10" rx="3" fill="#0d1122" stroke="#8b96c4" strokeWidth="1.5" />
            <line x1="42" y1="58" x2="42" y2="68" stroke="#8b96c4" strokeWidth="1.5" />
            <line x1="48" y1="58" x2="48" y2="68" stroke="#8b96c4" strokeWidth="1.5" />
            <line x1="54" y1="58" x2="54" y2="68" stroke="#8b96c4" strokeWidth="1.5" />
          </g>
        )}

        {opponent.id === 'witch' && (
          <g>
            <circle cx="48" cy="48" r="38" fill="#161433" stroke="#ffb347" strokeWidth="2.5" />
            {/* Hat brim & peak */}
            <ellipse cx="48" cy="39" rx="34" ry="8" fill="#272152" stroke="#ffb347" strokeWidth="2" />
            <path d="M28 38 L52 10 L68 38 Z" fill="#2e2663" stroke="#ffb347" strokeWidth="2" />
            <path d="M31 35 Q48 39 65 35" stroke="#2de3e8" strokeWidth="3.5" fill="none" />
            {/* Face silhouette */}
            <circle cx="48" cy="56" r="18" fill="#1c2248" />
            {/* Glowing eyes */}
            <ellipse cx="41" cy="54" rx="4.5" ry="3" fill="#ffe14d" />
            <ellipse cx="55" cy="54" rx="4.5" ry="3" fill="#ffe14d" />
            {/* Arcane diamond */}
            <polygon points="48,61 52,66 48,71 44,66" fill="#2de3e8" />
          </g>
        )}

        {opponent.id === 'boss' && (
          <g>
            <circle cx="48" cy="48" r="40" fill="#22192e" stroke="#ffe14d" strokeWidth="3" />
            {/* Golden Crown */}
            <path
              d="M22 33 L26 14 L38 25 L48 10 L58 25 L70 14 L74 33 Z"
              fill="#ffb347"
              stroke="#fff3b0"
              strokeWidth="1.8"
            />
            <circle cx="48" cy="24" r="3.5" fill="#e5383b" />
            {/* Armored visor head */}
            <path d="M22 36 L74 36 L68 72 L48 82 L28 72 Z" fill="#2b2654" stroke="#ffe14d" strokeWidth="2.5" />
            {/* Burning visor */}
            <path d="M28 48 L46 53 L48 49 L50 53 L68 48 L64 58 L32 58 Z" fill="#ffe14d" />
            <circle cx="38" cy="53" r="2.2" fill="#e5383b" />
            <circle cx="58" cy="53" r="2.2" fill="#e5383b" />
            {/* Jaw vents */}
            <path d="M36 66 L60 66" stroke="#2de3e8" strokeWidth="3" strokeLinecap="round" />
            <path d="M40 72 L56 72" stroke="#ffb347" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
      </svg>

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
          <path d="M6 23h16" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 3" />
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
