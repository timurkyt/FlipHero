// Headless physics smoke test: ball falls through the flipper gap and drains.

import { describe, it, expect } from 'vitest';
import { createWorld, addWall, addBall, Flipper, TABLE } from '../src/core/physics';
import { createRunState, registerDrain } from '../src/core/state';

function buildTable() {
  const world = createWorld();
  addWall(world, -10, TABLE.height / 2, 10, TABLE.height / 2);
  addWall(world, TABLE.width + 10, TABLE.height / 2, 10, TABLE.height / 2);
  addWall(world, TABLE.width / 2, TABLE.height + 10, TABLE.width / 2, 10);
  const left = new Flipper(world, 180, 120, 1);
  const right = new Flipper(world, TABLE.width - 180, 120, -1);
  const ball = addBall(world, TABLE.width / 2, TABLE.height - 100);
  return { world, left, right, ball };
}

describe('physics table', () => {
  it('ball drains through the flipper gap when flippers are idle', () => {
    const { world, ball } = buildTable();
    const dt = 1 / 60;
    let drained = false;
    for (let i = 0; i < 60 * 10 && !drained; i++) {
      world.step(dt, 8, 3);
      if (ball.getPosition().y < 10) drained = true;
    }
    expect(drained).toBe(true);
  });

  it('full run-over flow: 3 drains ends the run', () => {
    const state = createRunState();
    expect(state.ballsLeft).toBe(3);
    expect(registerDrain(state)).toBe('continue');
    expect(state.ballsLeft).toBe(2);
    expect(registerDrain(state)).toBe('continue');
    expect(state.ballsLeft).toBe(1);
    expect(registerDrain(state)).toBe('runOver');
    expect(state.ballsLeft).toBe(0);
  });

  it('drain resets the multiplier', () => {
    const state = createRunState();
    state.mult = 8;
    registerDrain(state);
    expect(state.mult).toBe(1);
  });

  it('flippers hold their rest angle when idle', () => {
    const world = createWorld();
    const left = new Flipper(world, 180, 120, 1);
    const dt = 1 / 60;
    for (let i = 0; i < 120; i++) {
      world.step(dt, 8, 3);
      left.update(false);
    }
    expect(left.body.getAngle()).toBeCloseTo(-0.6, 1);
  });

  it('flippers reach the active angle when held', () => {
    const world = createWorld();
    const left = new Flipper(world, 180, 120, 1);
    const dt = 1 / 60;
    for (let i = 0; i < 30; i++) {
      world.step(dt, 8, 3);
      left.update(true);
    }
    expect(left.body.getAngle()).toBeCloseTo(0.5, 1);
  });
});