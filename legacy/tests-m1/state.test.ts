import { describe, it, expect } from 'vitest';
import { createRunState, registerDrain, BALLS_PER_STAGE } from '../src/core/state';

describe('run state (Milestone 1)', () => {
  it('starts a run with 3 balls, stage 1, empty bench', () => {
    const s = createRunState(42);
    expect(s.ballsLeft).toBe(BALLS_PER_STAGE);
    expect(s.stage).toBe(1);
    expect(s.score).toBe(0);
    expect(s.bench).toEqual({});
  });

  it('drain decrements balls and continues until 0', () => {
    const s = createRunState();
    expect(registerDrain(s)).toBe('continue');
    expect(s.ballsLeft).toBe(2);
    expect(registerDrain(s)).toBe('continue');
    expect(s.ballsLeft).toBe(1);
    expect(registerDrain(s)).toBe('runOver');
    expect(s.ballsLeft).toBe(0);
  });

  it('drain resets the multiplier', () => {
    const s = createRunState();
    s.mult = 3.5;
    registerDrain(s);
    expect(s.mult).toBe(1);
  });
});