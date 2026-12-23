import { MODULE_SHOP_ITEMS, getModuleLabel, type BumperType, type HudSnapshot } from '../game/types';
import { CoinIcon, FlipHeroLogo, OpponentPortrait, UpgradeIcon } from './Artwork';

export function TitleOverlay({
  bestStage,
  bestScore,
  onStart,
  savedStage,
  onResume,
}: {
  bestStage: number;
  bestScore: number;
  onStart: () => void;
  savedStage: number | null;
  onResume: () => void;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center bg-[#060914]/70 px-6 text-center">
      <div className="animate-modal-enter flex w-full max-w-[380px] flex-col items-center gap-5">
        <FlipHeroLogo className="w-[300px] sm:w-[340px]" />

        <p className="max-w-[30ch] text-sm leading-relaxed text-[#c3cceb]">
          Launch, chain bumpers, shatter rival HP, and draft permanent pinball upgrades every stage.
        </p>

        {savedStage !== null && (
          <button
            type="button"
            onClick={onResume}
            className="h-12 min-w-[200px] cursor-pointer rounded-xl border border-[#2de3e8] px-8 font-display text-xl font-bold text-[#2de3e8] hover:bg-[#2de3e8]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2de3e8]"
          >
            Continue stage {savedStage}
          </button>
        )}

        <button
          type="button"
          onClick={onStart}
          className="flex h-13 min-w-[200px] cursor-pointer items-center justify-center rounded-xl bg-[#ffb347] px-8 font-display text-2xl font-extrabold tracking-wider text-[#080b18] shadow-[0_10px_30px_rgba(255,179,71,0.35)] transition-transform duration-150 hover:scale-[1.03] hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2de3e8]"
        >
          <span className="whitespace-nowrap">{savedStage === null ? 'Start Run' : 'New Run'}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#8b96c4]">
          <span>
            Best Stage <strong className="font-mono-num text-[#edf0ff]">{bestStage}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            High Score{' '}
            <strong className="font-mono-num text-[#ffb347]">
              {bestScore.toLocaleString()}
            </strong>
          </span>
        </div>

        <div className="pt-2 text-xs text-[#8b96c4]">
          ← → or Z / M Flippers · Space Launch · A/W/D Nudge · Esc Pause
        </div>
      </div>
    </div>
  );
}

export function ShopOverlay({
  snap,
  onPick,
}: {
  snap: HudSnapshot;
  onPick: (index: number) => void;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex flex-col justify-center bg-[#060914]/88 px-5 py-6">
      <div className="animate-modal-enter mx-auto flex w-full max-w-[400px] flex-col gap-4">
        <div className="text-center">
          <div className="text-xs font-semibold text-[#2de3e8]">
            {snap.isBoss ? 'Boss defeated' : 'Rival defeated'}
          </div>
          <h2 className="font-display mt-0.5 text-4xl font-extrabold tracking-wide text-[#edf0ff]">
            Stage <span className="font-mono-num">{snap.stage}</span> Cleared
          </h2>
          <p className="mt-1 text-xs text-[#8b96c4]">
            Choose one upgrade for the rest of this run (press 1, 2, or 3).
          </p>
          {snap.stageCoinReward > 0 && (
            <div className="font-mono-num mt-1.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#ffe14d]">
              <CoinIcon className="h-3.5 w-3.5" />
              +{snap.stageCoinReward} coins earned
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          {snap.offers.map((offer, i) => (
            <button
              key={offer.id}
              type="button"
              onClick={() => onPick(i)}
              className="group flex w-full cursor-pointer items-center gap-3.5 rounded-xl border border-[#2d3d78] bg-[#131b3d] px-4 py-3.5 text-left transition-all duration-150 hover:border-[#ffb347] hover:bg-[#1a2554] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb347]"
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#0b1026]"
                style={{ boxShadow: `inset 0 0 0 1px ${offer.accent}55` }}
              >
                <UpgradeIcon id={offer.id} color={offer.accent} className="h-6 w-6" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="font-display text-xl font-extrabold tracking-wide"
                    style={{ color: offer.accent }}
                  >
                    {offer.name}
                  </span>
                  <kbd className="keycap shrink-0">{i + 1}</kbd>
                </div>
                <p className="mt-0.5 text-xs leading-snug text-[#c3cceb]">{offer.description}</p>
                <div className="font-mono-num mt-1 text-[11px] font-bold text-[#ffb347]">
                  {offer.deltaText}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PlacementBanner({
  snap,
  onAutoPlace,
}: {
  snap: HudSnapshot;
  onAutoPlace: () => void;
}) {
  const accent =
    snap.placingType === 'm'
      ? '#ff9d3a'
      : snap.placingType === 'c'
        ? '#ffe14d'
        : snap.placingType === 'b'
          ? '#38f59a'
          : snap.placingType === 't'
            ? '#c084fc'
            : '#2de3e8';
  const label = snap.placingType ? getModuleLabel(snap.placingType) : 'Module';

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
      <div
        className="pointer-events-auto flex w-full max-w-[400px] items-center justify-between gap-3 rounded-xl border bg-[#0b1026]/95 px-3.5 py-2.5 shadow-xl"
        style={{ borderColor: accent }}
      >
        <div className="min-w-0">
          <div
            className="font-display text-lg font-extrabold leading-none tracking-wide"
            style={{ color: accent }}
          >
            Place {label}
          </div>
          <div className="mt-0.5 text-[11px] text-[#c3cceb]">
            {snap.placingType === 't'
              ? snap.pendingWarpPair
                ? 'Now click anywhere to place linked Pad B (2/2).'
                : 'Place Pad A (1/2) — Pad B links for free.'
              : snap.placingType === 'b'
                ? 'Click inside the box · Scroll wheel rotates aim.'
                : 'Click anywhere inside the box with space from others.'}
          </div>
        </div>
        <button
          type="button"
          onClick={onAutoPlace}
          className="h-9 shrink-0 cursor-pointer rounded-lg px-3.5 text-xs font-bold text-[#080b18] transition-transform hover:brightness-110 active:scale-[0.97]"
          style={{ backgroundColor: accent }}
        >
          Auto-Place
        </button>
      </div>
    </div>
  );
}

export function ArrangeBanner({
  snap,
  onSelectModule,
  onDone,
}: {
  snap: HudSnapshot;
  onSelectModule: (type: BumperType) => void;
  onDone: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
      <div className="pointer-events-auto flex w-full max-w-[420px] flex-col gap-2 rounded-xl border border-[#c4965a]/85 bg-[#0b1026]/95 px-3.5 py-2.5 shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display text-base font-extrabold leading-none tracking-wide text-[#f2d19b]">
              Arrange Modules
            </div>
            <div className="mt-0.5 text-[11px] text-[#c3cceb]">
              {snap.pendingWarpPair
                ? 'Click anywhere to place linked Pad B (free).'
                : snap.hasSelectedBumper
                  ? 'Click open spot to move · Wheel rotates Boost.'
                  : snap.selectedShopType === 'b'
                    ? 'Click to place · Scroll wheel rotates aim.'
                    : snap.selectedShopType === 't'
                      ? 'Click to place Pad A (1/2) — Pad B links free.'
                      : snap.selectedShopType
                        ? 'Click inside the box — keep spacing.'
                        : 'Click to move · Wheel rotates Boost Pads.'}
            </div>
          </div>
          <button
            type="button"
            onClick={onDone}
            className="h-8 shrink-0 cursor-pointer rounded-lg bg-[#ffb347] px-3 text-xs font-bold text-[#080b18] hover:brightness-110"
          >
            Done
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {MODULE_SHOP_ITEMS.map((item) => {
            const active = snap.selectedShopType === item.type;
            const affordable = snap.coins >= item.cost && snap.freeSlots > 0;
            const shortName =
              item.type === 'b'
                ? 'Boost'
                : item.type === 't'
                  ? 'Portal'
                  : item.name.replace(' Bumper', '');
            return (
              <button
                key={item.type}
                type="button"
                disabled={!affordable && !active}
                onClick={() => onSelectModule(item.type)}
                className={`flex h-7 min-w-[70px] flex-1 items-center justify-center gap-1 rounded-md border px-1.5 text-[11px] font-bold transition-colors ${
                  active
                    ? 'cursor-pointer bg-[#1b2754] text-[#edf0ff]'
                    : affordable
                      ? 'cursor-pointer border-[#31407a] bg-[#131b3d] text-[#c3cceb] hover:border-[#62d4ff]'
                      : 'cursor-not-allowed border-[#1e2648] bg-[#0e132b] text-[#5c6894]'
                }`}
                style={active ? { borderColor: item.accent, color: item.accent } : undefined}
              >
                <span className="truncate">{shortName}</span>
                <span className="font-mono-num text-[#ffe14d]">{item.cost}c</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function LoadoutTray({
  snap,
  onSelectModule,
  onRefund,
  onAutoFill,
  onReady,
}: {
  snap: HudSnapshot;
  onSelectModule: (type: BumperType) => void;
  onRefund: () => void;
  onAutoFill: () => void;
  onReady: () => void;
}) {
  const limitReached = snap.starterPlacedCount >= snap.starterMaxItems;
  const canLaunch = snap.starterPlacedCount > 0;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end p-2.5">
      <div className="pointer-events-auto animate-modal-enter rounded-xl border border-[#c4965a]/75 bg-[#0a0f24]/95 p-3 shadow-[0_-10px_32px_rgba(0,0,0,0.65)]">
        {/* Top info row */}
        <div className="mb-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-extrabold tracking-wide text-[#f2d19b]">
              Build Your Table
            </span>
            <span className="font-mono-num text-[#8b96c4]">
              {snap.starterPlacedCount}/{snap.starterMaxItems} placed
            </span>
          </div>
          <div className="font-mono-num inline-flex items-center gap-1 font-bold text-[#ffe14d]">
            <CoinIcon className="h-3.5 w-3.5" />
            {snap.coins}
          </div>
        </div>

        {/* 5 Module Shop Buttons (3 Core Bumpers + 2 Featured Specials) */}
        <div className="grid grid-cols-3 gap-1.5">
          {MODULE_SHOP_ITEMS.slice(0, 3).map((item, idx) => {
            const active = snap.selectedShopType === item.type;
            const affordable = snap.coins >= item.cost && !limitReached;
            const iconId =
              item.type === 's'
                ? 'score_bumper'
                : item.type === 'm'
                  ? 'mult_bumper'
                  : 'crit_bumper';

            return (
              <button
                key={item.type}
                type="button"
                disabled={!affordable && !active}
                onClick={() => onSelectModule(item.type)}
                className={`flex flex-col items-center gap-0.5 rounded-lg border px-2 py-1.5 text-center transition-all duration-150 ${
                  active
                    ? 'cursor-pointer bg-[#1b2754] shadow-md'
                    : affordable
                      ? 'cursor-pointer border-[#31407a] bg-[#121938] hover:border-[#62d4ff]'
                      : 'cursor-not-allowed border-[#1e2648] bg-[#0d1229] opacity-50'
                }`}
                style={active ? { borderColor: item.accent } : undefined}
              >
                <UpgradeIcon id={iconId} color={item.accent} className="h-4.5 w-4.5" />
                <span className="font-display text-sm font-extrabold leading-none text-[#edf0ff]">
                  {item.name.replace(' Bumper', '')}
                </span>
                <span className="font-mono-num inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#ffe14d]">
                  {item.cost}c
                  <span className="ml-1 text-[9px] font-normal text-[#8b96c4]">[{idx + 1}]</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {MODULE_SHOP_ITEMS.slice(3).map((item, idx) => {
            const active = snap.selectedShopType === item.type;
            const affordable = snap.coins >= item.cost && !limitReached;
            const iconId = item.type === 'b' ? 'boost_pad' : 'warp_tube';

            return (
              <button
                key={item.type}
                type="button"
                disabled={!affordable && !active}
                onClick={() => onSelectModule(item.type)}
                className={`flex items-center justify-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all duration-150 ${
                  active
                    ? 'cursor-pointer bg-[#1b2754] shadow-md'
                    : affordable
                      ? 'cursor-pointer border-[#3c3f7c] bg-[#141b3d] hover:border-[#c084fc]'
                      : 'cursor-not-allowed border-[#1e2648] bg-[#0d1229] opacity-50'
                }`}
                style={active ? { borderColor: item.accent } : undefined}
              >
                <UpgradeIcon id={iconId} color={item.accent} className="h-4.5 w-4.5 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <div className="font-display text-sm font-extrabold text-[#edf0ff]">
                    {item.name}
                  </div>
                  <div className="font-mono-num text-[10px] font-bold text-[#ffe14d]">
                    {item.cost}c <span className="font-normal text-[#8b96c4]">[{idx + 4}]</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom action row */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          {snap.hasSelectedBumper ? (
            <button
              type="button"
              onClick={onRefund}
              className="h-9 cursor-pointer rounded-lg border border-[#e5383b]/70 bg-[#2a1520] px-3 text-xs font-bold text-[#ff9aa0] hover:bg-[#3a1d2b]"
            >
              Refund
            </button>
          ) : (
            <button
              type="button"
              onClick={onAutoFill}
              disabled={limitReached}
              className={`h-9 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                limitReached
                  ? 'cursor-not-allowed border-[#1e2648] text-[#5e6a96]'
                  : 'cursor-pointer border-[#364785] bg-[#151e42] text-[#c3cceb] hover:border-[#2de3e8]'
              }`}
            >
              Auto-Fill {snap.starterMaxItems}
            </button>
          )}

          <button
            type="button"
            disabled={!canLaunch}
            onClick={onReady}
            className={`h-9 flex-1 rounded-lg font-display text-lg font-extrabold tracking-wide transition-all ${
              canLaunch
                ? 'cursor-pointer bg-[#ffb347] text-[#080b18] hover:brightness-110 active:scale-[0.98]'
                : 'cursor-not-allowed bg-[#20284d] text-[#6d78a6]'
            }`}
          >
            {canLaunch ? 'Play Table' : 'Place at least 1'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PauseOverlay({
  muted,
  onResume,
  onRestart,
  onToggleMute,
  onTitle,
}: {
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onTitle: () => void;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-[#060914]/84 px-6">
      <div className="animate-modal-enter flex w-full max-w-[320px] flex-col gap-4 rounded-xl border border-[#2d3d78] bg-[#101633] p-6 text-center shadow-2xl">
        <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#edf0ff]">
          Paused
        </h2>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="h-11 w-full cursor-pointer rounded-lg bg-[#ffb347] font-display text-xl font-extrabold tracking-wide text-[#080b18] transition-transform duration-150 hover:brightness-110 active:scale-[0.98]"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="h-10 w-full cursor-pointer rounded-lg border border-[#324280] bg-[#18214a] text-sm font-semibold text-[#edf0ff] transition-colors hover:border-[#2de3e8]"
          >
            Restart Run
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="h-10 w-full cursor-pointer rounded-lg border border-[#324280] bg-[#141c3d] text-sm font-semibold text-[#edf0ff] transition-colors hover:border-[#ffb347]"
          >
            {muted ? 'Unmute Sound' : 'Mute Sound'}
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="mt-1 h-9 w-full cursor-pointer text-xs font-medium text-[#8b96c4] underline-offset-4 hover:text-[#edf0ff] hover:underline"
          >
            Return to Title
          </button>
        </div>

        <div className="border-t border-[#252f5b] pt-3 text-xs text-[#8b96c4]">
          ← → Flippers · Space Launch · A/W/D Nudge
        </div>
      </div>
    </div>
  );
}

export function GameOverOverlay({
  snap,
  onRestart,
  onTitle,
}: {
  snap: HudSnapshot;
  onRestart: () => void;
  onTitle: () => void;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-[#060914]/88 px-6">
      <div className="animate-modal-enter flex w-full max-w-[350px] flex-col items-center gap-4 rounded-xl border border-[#2d3d78] bg-[#101633] p-6 text-center shadow-2xl">
        <OpponentPortrait opponent={snap.opponent} hitFlashSeq={0} size={74} />

        <div>
          {(snap.stats.isNewBestStage || snap.stats.isNewBestScore) && (
            <div className="text-xs font-bold text-[#ffe14d]">New Personal Best</div>
          )}
          <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#edf0ff]">
            Run Over
          </h2>
          <p className="mt-1 text-xs text-[#8b96c4]">
            Stopped by {snap.isBoss ? `Boss: ${snap.opponent.name}` : snap.opponent.name} on stage{' '}
            <span className="font-mono-num text-[#edf0ff]">{snap.stage}</span>.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-x-4 gap-y-2.5 border-y border-[#252f5b] py-3 text-left text-xs">
          <div>
            <div className="text-[#8b96c4]">Final Score</div>
            <div className="font-mono-num text-lg font-bold text-[#ffb347]">
              {snap.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[#8b96c4]">Stage Reached</div>
            <div className="font-mono-num text-lg font-bold text-[#2de3e8]">{snap.stage}</div>
          </div>
          <div>
            <div className="text-[#8b96c4]">Peak Combo</div>
            <div className="font-mono-num text-base font-bold text-[#edf0ff]">
              ×{snap.stats.peakCombo.toFixed(1)}
            </div>
          </div>
          <div>
            <div className="text-[#8b96c4]">Crits / Hits</div>
            <div className="font-mono-num text-base font-bold text-[#ffe14d]">
              {snap.stats.totalCrits} / {snap.stats.totalHits}
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="h-12 w-full cursor-pointer rounded-xl bg-[#ffb347] font-display text-2xl font-extrabold tracking-wider text-[#080b18] shadow-[0_8px_24px_rgba(255,179,71,0.3)] transition-transform duration-150 hover:brightness-110 active:scale-[0.98]"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="h-9 w-full cursor-pointer text-xs font-medium text-[#8b96c4] underline-offset-4 hover:text-[#edf0ff] hover:underline"
          >
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
