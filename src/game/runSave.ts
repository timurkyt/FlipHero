import type { BumperDef, UpgradeId, UpgradeOffer } from './types';

export const RUN_KEY = 'fliphero.run.v1';

/** Everything needed to rebuild a run at a stage boundary. */
export interface SavedRun {
  stage: number; score: number; coins: number; base: number; mult: number;
  critChance: number; maxBalls: number; gravityMult: number; flipperLength: number;
  peakCombo: number; totalCrits: number; totalHits: number;
  lastScaleTier: number; nextBumperId: number; nextWarpPairId: number;
  bumpers: BumperDef[];
  upgrades: Array<[UpgradeId, number]>;
  /** Non-empty when the stage is already cleared and the draft is waiting. */
  offers: UpgradeOffer[];
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function writeRun(run: SavedRun | null, store?: Store): void {
  try {
    const s = store ?? localStorage;
    if (run) s.setItem(RUN_KEY, JSON.stringify(run));
    else s.removeItem(RUN_KEY);
  } catch {
    // storage unavailable: the run just is not resumable
  }
}

export function readRun(store?: Store): SavedRun | null {
  try {
    const run = JSON.parse((store ?? localStorage).getItem(RUN_KEY) ?? 'null');
    const ok = run && run.stage >= 1 && Array.isArray(run.bumpers) &&
      Array.isArray(run.upgrades) && Array.isArray(run.offers);
    return ok ? (run as SavedRun) : null;
  } catch {
    return null;
  }
}
