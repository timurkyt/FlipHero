import { describe, expect, it } from 'vitest';
import { DIVIDERS, TUNNEL, entersTunnel } from '../src/game/features';
import { PinballPhysics } from '../src/game/physics';
import { MINI_POD } from '../src/game/types';

describe('rocket tunnel', () => {
  it('only takes a ball moving up into the mouth', () => {
    expect(entersTunnel({ ...TUNNEL.mouth, vy: -300 })).toBe(true);
    expect(entersTunnel({ ...TUNNEL.mouth, vy: 300 })).toBe(false);
    expect(entersTunnel({ x: 200, y: TUNNEL.mouth.y, vy: -300 })).toBe(false);
  });
});

describe('reflector walls', () => {
  // Drop a ball into each lane beside the inlane dividers: it must not wedge there.
  it.each([21, 45, 402, 426])('ball dropped at x=%s does not stick', (x) => {
    const physics = new PinballPhysics();
    physics.spawnBall();
    physics.teleportAndLaunch(x, DIVIDERS[0].y1 - 30, 0, 60);
    for (let i = 0; i < 240; i++) physics.step(1 / 60);
    expect(physics.getBallState().y).toBeGreaterThan(DIVIDERS[0].y2);
  });
});

describe('chamber exit', () => {
  it('drops the ball down the left outlane and on to the flipper side', () => {
    const physics = new PinballPhysics();
    physics.spawnBall();
    physics.teleportAndLaunch(MINI_POD.exitEnd.x, MINI_POD.exitEnd.y, 0, 180);
    let lowest = 0;
    for (let i = 0; i < 120; i++) {
      physics.step(1 / 60);
      const b = physics.getBallState();
      if (b.y > DIVIDERS[0].y1 && b.y < DIVIDERS[0].y2) expect(b.x).toBeLessThan(DIVIDERS[0].x1);
      lowest = Math.max(lowest, b.y);
    }
    expect(lowest).toBeGreaterThan(DIVIDERS[0].y2);
  });
});
