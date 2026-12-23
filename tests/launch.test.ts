import { describe, expect, it } from 'vitest';
import { PinballPhysics } from '../src/game/physics';

describe('launch lane', () => {
  it.each([0.25, 0.5, 0.75, 1])('power %s clears the lane and closes the gate', (power) => {
    const physics = new PinballPhysics();
    physics.spawnBall();
    for (let i = 0; i < 30; i++) physics.step(1 / 60);
    expect(physics.launchBall(power)).toBe(true);
    let steps = 0;
    while (!physics.isGateClosed() && steps++ < 300) physics.step(1 / 60);
    expect(physics.isGateClosed()).toBe(true);
  });
});
