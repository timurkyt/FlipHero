import { describe, expect, it } from 'vitest';
import { PinballPhysics } from '../src/game/physics';
import {
  FLIPPER_REST_ANGLE,
  FLIPPER_UP_ANGLE,
  SHOOTER_SPAWN,
  TABLE_H,
} from '../src/game/types';

function advance(physics: PinballPhysics, seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 120); i++) physics.step(1 / 120);
}

describe('physics foundation', () => {
  it.each([0, 1] as const)('flipper %s moves independently and returns to rest', (side) => {
    const physics = new PinballPhysics();
    try {
      physics.setFlippersPressed(side === 0, side === 1);
      advance(physics, 0.25);
      const angles = physics.getFlipperAngles();
      const direction = side === 0 ? 1 : -1;
      expect(angles[side]).toBeCloseTo(direction * FLIPPER_UP_ANGLE, 1);
      expect(angles[1 - side]).toBeCloseTo(-direction * FLIPPER_REST_ANGLE, 1);
      physics.setFlippersPressed(false, false);
      advance(physics, 0.25);
      const [left, right] = physics.getFlipperAngles();
      expect(left).toBeCloseTo(FLIPPER_REST_ANGLE, 1);
      expect(right).toBeCloseTo(-FLIPPER_REST_ANGLE, 1);
    } finally {
      physics.destroy();
    }
  });

  it('lets a centered ball drain and resets the launcher on spawn', () => {
    const physics = new PinballPhysics();
    try {
      physics.teleportAndLaunch(223.5, 720, 0, 160);
      advance(physics, 0.75);
      expect(physics.getBallState().y).toBeGreaterThan(TABLE_H + 34);
      physics.spawnBall();
      const ball = physics.getBallState();
      expect(ball.x).toBeCloseTo(SHOOTER_SPAWN.x);
      expect(ball.y).toBeCloseTo(SHOOTER_SPAWN.y);
      expect(ball.speed).toBeCloseTo(0);
      expect(physics.isGateClosed()).toBe(false);
      expect(physics.isBallInShooter()).toBe(true);
    } finally {
      physics.destroy();
    }
  });

  it('replays identical fixed-step launch and flipper inputs deterministically', () => {
    function replay() {
      const physics = new PinballPhysics();
      try {
        physics.spawnBall();
        advance(physics, 0.25);
        expect(physics.launchBall(0.75)).toBe(true);
        const states = [];
        for (let i = 0; i < 240; i++) {
          physics.setFlippersPressed(i >= 100 && i < 125, i >= 150 && i < 175);
          physics.step(1 / 120);
          if (i % 20 === 0) states.push(physics.getBallState());
        }
        return states;
      } finally {
        physics.destroy();
      }
    }
    expect(replay()).toEqual(replay());
  });

  it('rejects launch input when the ball is already on the playfield', () => {
    const physics = new PinballPhysics();
    try {
      physics.teleportAndLaunch(223.5, 450, 30, 60);
      const before = physics.getBallState();
      expect(physics.launchBall(1)).toBe(false);
      expect(physics.getBallState()).toEqual(before);
    } finally {
      physics.destroy();
    }
  });
});
