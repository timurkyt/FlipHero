// Pure run-state logic (no Phaser/Planck imports) so it is unit-testable headlessly.

export interface RunState {
  seed: number;
  stage: number;
  ballsLeft: number;
  score: number;
  bestCombo: number;
  mult: number;
  coins: number;
  bench: Record<string, number>;
  perks: string[];
}

export const BALLS_PER_STAGE = 3; // DESIGN.md: 3 balls per stage, replenished at stage start

export function createRunState(seed = Date.now()): RunState {
  return {
    seed,
    stage: 1,
    ballsLeft: BALLS_PER_STAGE,
    score: 0,
    bestCombo: 0,
    mult: 1,
    coins: 0,
    bench: {},
    perks: [],
  };
}

export type DrainResult = 'continue' | 'runOver';

/** A ball drained: lose one ball, reset multiplier. Run ends when balls hit 0. */
export function registerDrain(state: RunState): DrainResult {
  state.ballsLeft -= 1;
  state.mult = 1;
  return state.ballsLeft <= 0 ? 'runOver' : 'continue';
}