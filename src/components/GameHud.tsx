import { ArrowUp, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import { CoinIcon, OpponentPortrait, UpgradeIcon } from './Artwork';

interface LeftRailProps {
  snap: HudSnapshot;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onLaunch: () => void;
  onNudge: () => void;
  onToggleArrange: () => void;
}

export function LeftCabinetRail({
  snap,
  onToggleMute,
  onTogglePause,
  onLaunch,
  onNudge,
  onToggleArrange,
}: LeftRailProps) {
  const comboPct = Math.min(100, Math.max(0, ((snap.combo - 1) / 4) * 100));
  const comboColor =
    snap.combo >= 3.5 ? '#ffe14d' : snap.combo >= 2 ? '#ffb347' : '#2de3e8';

  return (
    <aside className="rail-panel hidden w-[238px] shrink-0 flex-col gap-5 rounded-xl p-5 lg:flex">
      {/* Stage & Balls */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-3xl font-extrabold leading-none tracking-wide text-[#edf0ff]">
            Stage <span className="font-mono-num">{snap.stage}</span>
          </h2>
          {snap.isBoss && (
            <span className="font-display text-base font-bold tracking-wider text-[#ffe14d]">
              Boss
            </span>
          )}
        </div>
        <div className="flex items-center gap-2" aria-label={`${snap.balls} of ${snap.maxBalls} balls remaining`}>
          {Array.from({ length: snap.maxBalls }).map((_, i) => {
            const active = i < snap.balls;
            return (
              <span
                key={i}
                className="inline-block h-3.5 w-3.5 rounded-full transition-transform duration-150"
                style={{
                  background: active
                    ? 'radial-gradient(circle at 35% 32%, #ffffff 0%, #c8d7fb 42%, #596999 100%)'
                    : 'rgba(20, 27, 56, 0.9)',
                  boxShadow: active
                    ? '0 0 8px rgba(45, 227, 232, 0.45)'
                    : 'inset 0 0 0 1.5px rgba(91, 106, 154, 0.5)',
                  transform: active ? 'scale(1)' : 'scale(0.86)',
                }}
              />
            );
          })}
          <span className="font-mono-num ml-1 text-xs text-[#8b96c4]">
            {snap.balls}/{snap.maxBalls}
          </span>
        </div>
      </div>

      <div className="h-px bg-[#252f5b]" />

      {/* Score & Coins readout */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-[#8b96c4]">Score</span>
          <div className="font-mono-num text-[34px] font-bold leading-none tracking-tight text-[#ffb347]">
            {String(snap.score).padStart(6, '0')}
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-[#8b96c4]">Coins</span>
          <span className="font-mono-num inline-flex items-center gap-1.5 font-bold text-[#ffe14d]">
            <CoinIcon className="h-4 w-4" />
            {snap.coins}
          </span>
        </div>
      </div>

      {/* Formula breakdown */}
      <div className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-[#8b96c4]">Base Bonus</span>
          <span className="font-mono-num font-bold text-[#2de3e8]">+{snap.base}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#8b96c4]">Multiplier</span>
          <span className="font-mono-num font-bold text-[#ffb347]">×{snap.mult.toFixed(1)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#8b96c4]">Crit Chance</span>
          <span className="font-mono-num font-bold text-[#ffe14d]">
            {Math.round(snap.critChance * 100)}%
          </span>
        </div>
      </div>

      {/* Combo gauge */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-[#8b96c4]">Combo</span>
          <span
            className="font-mono-num text-base font-bold transition-colors duration-150"
            style={{ color: comboColor }}
          >
            ×{snap.combo.toFixed(1)}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1a2247]">
          <div
            className="h-full transition-all duration-100"
            style={{
              width: `${comboPct}%`,
              background: `linear-gradient(90deg, #2de3e8 0%, ${comboColor} 100%)`,
              boxShadow: comboPct > 15 ? `0 0 12px ${comboColor}88` : 'none',
            }}
          />
        </div>
      </div>

      {/* Live situational actions */}
      <div className="flex flex-col gap-2 pt-1">
        {snap.ballInShooter && (snap.mode === 'READY' || snap.mode === 'PLAYING') && (
          <button
            type="button"
            onClick={onLaunch}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#ffb347] px-4 text-sm font-bold text-[#090d1f] transition-transform duration-150 hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2de3e8]"
          >
            <ArrowUp className="h-4 w-4" />
            <span className="whitespace-nowrap">Launch Ball</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#303d75] bg-[#161e42] px-3 text-xs font-semibold text-[#edf0ff] transition-colors hover:border-[#2de3e8] hover:bg-[#1e2958] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb347]"
            aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {snap.muted ? <VolumeX className="h-4 w-4 text-[#8b96c4]" /> : <Volume2 className="h-4 w-4 text-[#2de3e8]" />}
            <span className="whitespace-nowrap">{snap.muted ? 'Muted' : 'Sound'}</span>
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#303d75] bg-[#161e42] px-3 text-xs font-semibold text-[#edf0ff] transition-colors hover:border-[#ffb347] hover:bg-[#1e2958] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb347]"
            aria-label={snap.mode === 'PAUSED' ? 'Resume game' : 'Pause game'}
          >
            {snap.mode === 'PAUSED' ? <Play className="h-4 w-4 text-[#ffb347]" /> : <Pause className="h-4 w-4 text-[#ffb347]" />}
            <span className="whitespace-nowrap">{snap.mode === 'PAUSED' ? 'Resume' : 'Pause'}</span>
          </button>
        </div>

        {snap.mode === 'READY' && (
          <button
            type="button"
            onClick={onToggleArrange}
            className={`flex h-9 w-full cursor-pointer items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors ${
              snap.arranging
                ? 'border-[#ffb347] bg-[#2a2442] text-[#ffb347]'
                : 'border-[#303d75] bg-[#141c3d] text-[#2de3e8] hover:border-[#2de3e8]'
            }`}
          >
            <span className="whitespace-nowrap">
              {snap.arranging ? 'Done Arranging' : 'Arrange Deck'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onNudge}
          disabled={!snap.nudgeReady}
          className={`flex h-9 w-full items-center justify-center rounded-lg border px-3 text-xs font-semibold transition-colors ${
            snap.nudgeReady
              ? 'cursor-pointer border-[#303d75] bg-[#141c3d] text-[#edf0ff] hover:border-[#2de3e8]'
              : 'cursor-not-allowed border-[#1e264d] bg-[#0e1430] text-[#5e6a96]'
          }`}
        >
          <span className="whitespace-nowrap">Nudge Up (W / ↑)</span>
        </button>
      </div>

      {/* Compact key hints */}
      <div className="mt-auto flex flex-col gap-1.5 border-t border-[#252f5b] pt-3 text-xs text-[#8b96c4]">
        <div className="flex items-center justify-between">
          <span>Flippers</span>
          <span className="flex items-center gap-1">
            <kbd className="keycap">←</kbd>
            <kbd className="keycap">→</kbd>
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Nudge</span>
          <span className="flex items-center gap-1">
            <kbd className="keycap">A</kbd>
            <kbd className="keycap">W</kbd>
            <kbd className="keycap">D</kbd>
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Launch</span>
          <kbd className="keycap">Space</kbd>
        </div>
        <div className="flex items-center justify-between">
          <span>Pause</span>
          <kbd className="keycap">Esc</kbd>
        </div>
      </div>
    </aside>
  );
}

export function RightRivalRail({ snap }: { snap: HudSnapshot }) {
  const hpPct = snap.hpMax > 0 ? Math.max(0, Math.min(100, (snap.hp / snap.hpMax) * 100)) : 0;

  return (
    <aside className="rail-panel hidden w-[238px] shrink-0 flex-col gap-5 rounded-xl p-5 lg:flex">
      {/* Rival header & portrait */}
      <div className="flex flex-col items-center gap-3 text-center">
        <OpponentPortrait opponent={snap.opponent} hitFlashSeq={snap.hitFlashSeq} size={98} />
        <div>
          <h2
            className="font-display text-2xl font-extrabold leading-tight tracking-wide"
            style={{ color: snap.isBoss ? '#ffe14d' : '#edf0ff' }}
          >
            {snap.isBoss ? `Boss: ${snap.opponent.name}` : snap.opponent.name}
          </h2>
          <p className="mt-0.5 text-xs text-[#8b96c4]">{snap.opponent.trait}</p>
        </div>
      </div>

      {/* HP Bar */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium text-[#8b96c4]">Rival HP</span>
          <span className="font-mono-num font-bold text-[#edf0ff]">
            {snap.hp.toLocaleString()} / {snap.hpMax.toLocaleString()}
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-[#1a2247]">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${hpPct}%`,
              background: snap.isBoss
                ? 'linear-gradient(90deg, #e5383b 0%, #ffb347 100%)'
                : 'linear-gradient(90deg, #c92629 0%, #ff5a5f 100%)',
              boxShadow: '0 0 12px rgba(229, 56, 59, 0.4)',
            }}
          />
        </div>
        {snap.ballSaveActive && (
          <div className="mt-0.5 text-center text-xs font-semibold text-[#2de3e8]">
            Ball Save active
          </div>
        )}
      </div>

      <div className="h-px bg-[#252f5b]" />

      {/* Run upgrades list */}
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-lg font-bold tracking-wide text-[#edf0ff]">
            Run Upgrades
          </h3>
          <span className="font-mono-num text-xs text-[#8b96c4]">
            {snap.freeSlots}/{snap.totalSlots} free
          </span>
        </div>

        {snap.upgrades.length === 0 ? (
          <p className="text-xs leading-relaxed text-[#8b96c4]">
            Clear a stage to draft permanent table upgrades.
          </p>
        ) : (
          <ul className="flex flex-col gap-2 overflow-y-auto pr-1">
            {snap.upgrades.map((u) => (
              <li key={u.id} className="flex items-center gap-2.5 text-sm">
                <UpgradeIcon id={u.id} color={u.accent} className="h-5 w-5 shrink-0" />
                <span className="truncate text-[#edf0ff]">{u.name}</span>
                <span className="font-mono-num ml-auto text-xs font-bold text-[#ffb347]">
                  ×{u.count}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Personal Best footer */}
      <div className="mt-auto border-t border-[#252f5b] pt-3 text-xs text-[#8b96c4]">
        <div className="flex items-center justify-between">
          <span>Best Stage</span>
          <span className="font-mono-num font-bold text-[#edf0ff]">{snap.bestStage}</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span>High Score</span>
          <span className="font-mono-num font-bold text-[#ffb347]">
            {snap.bestScore.toLocaleString()}
          </span>
        </div>
      </div>
    </aside>
  );
}

export function MobileTopHud({
  snap,
  onToggleMute,
  onTogglePause,
}: {
  snap: HudSnapshot;
  onToggleMute: () => void;
  onTogglePause: () => void;
}) {
  const hpPct = snap.hpMax > 0 ? Math.max(0, Math.min(100, (snap.hp / snap.hpMax) * 100)) : 0;

  return (
    <div className="flex w-full shrink-0 flex-col gap-1.5 px-3 pt-2 pb-1 lg:hidden">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-xl font-extrabold tracking-wide text-[#edf0ff]">
            Stage <span className="font-mono-num">{snap.stage}</span>
          </span>
          <span className="text-[#4a578a]">·</span>
          <span className="font-mono-num text-sm font-bold text-[#ffb347]">
            {String(snap.score).padStart(6, '0')}
          </span>
          <span className="text-[#4a578a]">·</span>
          <span className="font-mono-num inline-flex items-center gap-1 text-xs font-bold text-[#ffe14d]">
            <CoinIcon className="h-3.5 w-3.5" />
            {snap.coins}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-mono-num mr-1 text-xs text-[#edf0ff]">
            {'●'.repeat(snap.balls)}
          </span>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#303d75] bg-[#141c3d] text-[#edf0ff]"
          >
            {snap.muted ? <VolumeX className="h-4 w-4 text-[#8b96c4]" /> : <Volume2 className="h-4 w-4 text-[#2de3e8]" />}
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Pause game"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#303d75] bg-[#141c3d] text-[#ffb347]"
          >
            {snap.mode === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Compact HP strip */}
      <div className="flex items-center gap-2">
        <span className="truncate text-[11px] font-semibold text-[#8b96c4]">
          {snap.isBoss ? `Boss: ${snap.opponent.name}` : snap.opponent.name}
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#1a2247]">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${hpPct}%`,
              background: 'linear-gradient(90deg, #c92629 0%, #ff5a5f 100%)',
            }}
          />
        </div>
        <span className="font-mono-num text-[11px] text-[#edf0ff]">
          {snap.hp.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

export function MobileBottomControls({
  snap,
  onLeft,
  onRight,
  onLaunch,
}: {
  snap: HudSnapshot;
  onLeft: (down: boolean) => void;
  onRight: (down: boolean) => void;
  onLaunch: () => void;
}) {
  if (snap.mode !== 'READY' && snap.mode !== 'PLAYING') return null;
  return (
    <div className="flex w-full shrink-0 items-center justify-between gap-2 px-3 pt-1 pb-2.5 lg:hidden">
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onLeft(true);
        }}
        onPointerUp={() => onLeft(false)}
        onPointerCancel={() => onLeft(false)}
        onPointerLeave={() => onLeft(false)}
        className="flex h-12 flex-1 cursor-pointer items-center justify-center rounded-lg border border-[#303d75] bg-[#161f45] text-sm font-bold text-[#edf0ff] active:bg-[#24326b]"
      >
        Left
      </button>
      {snap.ballInShooter && (
        <button
          type="button"
          onClick={onLaunch}
          className="flex h-12 min-w-[104px] cursor-pointer items-center justify-center rounded-lg bg-[#ffb347] px-4 text-sm font-bold text-[#090d1f] active:brightness-110"
        >
          Launch
        </button>
      )}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          onRight(true);
        }}
        onPointerUp={() => onRight(false)}
        onPointerCancel={() => onRight(false)}
        onPointerLeave={() => onRight(false)}
        className="flex h-12 flex-1 cursor-pointer items-center justify-center rounded-lg border border-[#303d75] bg-[#161f45] text-sm font-bold text-[#edf0ff] active:bg-[#24326b]"
      >
        Right
      </button>
    </div>
  );
}
