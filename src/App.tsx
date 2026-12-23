import { useCallback, useEffect, useRef, useState } from 'react';
import { createFlipHeroGame, type FlipHeroHandle } from './game/FlipHeroScene';
import {
  FLIPPER_BASE_LENGTH,
  OPPONENTS,
  STARTING_COINS,
  STARTER_MAX_ITEMS,
  TOTAL_GRID_SLOTS,
  type BumperType,
  type HudSnapshot,
} from './game/types';
import {
  LeftCabinetRail,
  MobileBottomControls,
  MobileTopHud,
  RightRivalRail,
} from './components/GameHud';
import {
  ArrangeBanner,
  GameOverOverlay,
  LoadoutTray,
  PauseOverlay,
  PlacementBanner,
  ShopOverlay,
  TitleOverlay,
} from './components/Overlays';

const INITIAL_SNAPSHOT: HudSnapshot = {
  mode: 'TITLE',
  savedStage: null,
  stage: 1,
  isBoss: false,
  score: 0,
  base: 0,
  mult: 1,
  combo: 1,
  critChance: 0.1,
  gravityScale: 1,
  flipperLength: FLIPPER_BASE_LENGTH,
  balls: 3,
  maxBalls: 3,
  hp: 2000,
  hpMax: 2000,
  opponent: OPPONENTS[0],
  hitFlashSeq: 0,
  lastDamage: 0,
  lastWasCrit: false,
  upgrades: [],
  offers: [],
  bestStage: 1,
  bestScore: 0,
  muted: false,
  ballInShooter: true,
  ballSaveActive: false,
  nudgeReady: false,
  plungerCharge: 0,
  freeSlots: TOTAL_GRID_SLOTS,
  totalSlots: TOTAL_GRID_SLOTS,
  coins: STARTING_COINS,
  stageCoinReward: 0,
  starterPlacedCount: 0,
  starterMaxItems: STARTER_MAX_ITEMS,
  selectedShopType: 's',
  placingType: null,
  arranging: false,
  hasSelectedBumper: false,
  pendingWarpPair: false,
  stats: {
    peakCombo: 1,
    totalCrits: 0,
    totalHits: 0,
    stageDamage: 0,
    isNewBestStage: false,
    isNewBestScore: false,
  },
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<FlipHeroHandle | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAPSHOT);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const handle = createFlipHeroGame(el, (nextSnap) => {
      setSnap(nextSnap);
    });
    handleRef.current = handle;

    return () => {
      handle.destroy();
      handleRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => handleRef.current?.startRun(), []);
  const handleResume = useCallback(() => handleRef.current?.resumeRun(), []);
  const handleTitle = useCallback(() => handleRef.current?.goToTitle(), []);
  const handleTogglePause = useCallback(() => handleRef.current?.togglePause(), []);
  const handleToggleMute = useCallback(() => handleRef.current?.toggleMute(), []);
  const handleToggleArrange = useCallback(() => handleRef.current?.toggleArrange(), []);
  const handleSelectShopModule = useCallback(
    (type: BumperType) => handleRef.current?.selectShopModule(type),
    []
  );
  const handleRefund = useCallback(() => handleRef.current?.refundSelectedBumper(), []);
  const handleAutoFill = useCallback(() => handleRef.current?.autoFillStarter(), []);
  const handleFinishLoadout = useCallback(() => handleRef.current?.finishLoadout(), []);
  const handleAutoPlace = useCallback(() => handleRef.current?.autoPlaceBumper(), []);
  const handlePickUpgrade = useCallback((i: number) => handleRef.current?.selectUpgrade(i), []);
  const handleLaunch = useCallback(() => handleRef.current?.triggerLaunch(0.92), []);
  const handleNudge = useCallback(() => handleRef.current?.triggerNudge(), []);
  const handleLeft = useCallback((down: boolean) => handleRef.current?.setLeftFlipper(down), []);
  const handleRight = useCallback((down: boolean) => handleRef.current?.setRightFlipper(down), []);

  const showRails = snap.mode !== 'TITLE';

  return (
    <main className="arcade-backdrop relative flex h-dvh w-screen flex-col items-center justify-center overflow-hidden lg:flex-row lg:gap-5 lg:px-6 lg:py-1">
      {/* Compact mobile top bar (only during active run / overlays) */}
      {showRails && (
        <MobileTopHud
          snap={snap}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
        />
      )}

      {/* Desktop Left Cabinet Rail */}
      {showRails && (
        <LeftCabinetRail
          snap={snap}
          onToggleMute={handleToggleMute}
          onTogglePause={handleTogglePause}
          onLaunch={handleLaunch}
          onNudge={handleNudge}
          onToggleArrange={handleToggleArrange}
        />
      )}

      {/* Center Handcrafted Walnut & Brass Pinball Cabinet */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 py-1 lg:h-full lg:flex-none lg:p-0">
        <div className="table-shell relative aspect-[480/820] h-full max-h-full max-w-full rounded-[28px]">
          <div className="table-inner-bezel">
            {/* Isolated Phaser canvas mount */}
            <div ref={mountRef} className="h-full w-full" />

            {/* Ultra-subtle glass reflection highlight */}
            <div className="table-glass-sheen pointer-events-none absolute inset-0" />

            {/* Modal overlays strictly framed inside cabinet bezel */}
            {snap.mode === 'TITLE' && (
              <TitleOverlay
                bestStage={snap.bestStage}
                bestScore={snap.bestScore}
                onStart={handleStart}
                savedStage={snap.savedStage}
                onResume={handleResume}
              />
            )}

            {snap.mode === 'LOADOUT' && (
              <LoadoutTray
                snap={snap}
                onSelectModule={handleSelectShopModule}
                onRefund={handleRefund}
                onAutoFill={handleAutoFill}
                onReady={handleFinishLoadout}
              />
            )}

            {snap.mode === 'SHOP' && (
              <ShopOverlay snap={snap} onPick={handlePickUpgrade} />
            )}

            {snap.mode === 'PLACE' && (
              <PlacementBanner snap={snap} onAutoPlace={handleAutoPlace} />
            )}

            {snap.mode === 'READY' && snap.arranging && (
              <ArrangeBanner
                snap={snap}
                onSelectModule={handleSelectShopModule}
                onDone={handleToggleArrange}
              />
            )}

            {snap.mode === 'PAUSED' && (
              <PauseOverlay
                muted={snap.muted}
                onResume={handleTogglePause}
                onRestart={handleStart}
                onToggleMute={handleToggleMute}
                onTitle={handleTitle}
              />
            )}

            {snap.mode === 'GAME_OVER' && (
              <GameOverOverlay
                snap={snap}
                onRestart={handleStart}
                onTitle={handleTitle}
              />
            )}
          </div>
        </div>
      </div>

      {/* Desktop Right Rival Rail */}
      {showRails && <RightRivalRail snap={snap} />}

      {/* Compact mobile touch flipper controls */}
      {showRails && (
        <MobileBottomControls
          snap={snap}
          onLeft={handleLeft}
          onRight={handleRight}
          onLaunch={handleLaunch}
        />
      )}
    </main>
  );
}
