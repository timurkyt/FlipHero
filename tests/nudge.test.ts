import { describe, expect, it } from 'vitest';
import { PinballPhysics } from '../src/game/physics';
import {
  canManualNudge, FLIPPER_KEYS, getNudgeDirection, getRescueNudge,
  isRescueCandidate, MANUAL_NUDGE, NUDGE_COOLDOWN_SECONDS,
} from '../src/game/nudge';
import { FLIPPER_BASE_LENGTH, FLIPPER_LEFT_PIVOT, FLIPPER_RIGHT_PIVOT, FLIPPER_UP_ANGLE, TABLE_H } from '../src/game/types';

describe('directional nudge', () => {
  it.each([['KeyA', 'left'], ['KeyW', 'up'], ['ArrowUp', 'up'], ['KeyD', 'right']] as const)(
    'maps %s to %s', (key, direction) => expect(getNudgeDirection(key)).toBe(direction),
  );

  it('does not trigger nudges on flipper keys', () => {
    for (const key of FLIPPER_KEYS.flat()) expect(getNudgeDirection(key)).toBeUndefined();
  });

  it.each(['left', 'up', 'right'] as const)('applies a repeatable %s impulse to the real physics ball', (direction) => {
    const physics = new PinballPhysics();
    try {
      const initialVx = 30;
      for (let i = 0; i < 2; i++) {
        physics.teleportAndLaunch(223.5, 500, initialVx, 150);
        const { vx, vy } = MANUAL_NUDGE[direction];
        physics.applyNudge(vx, vy);
        const ball = physics.getBallState();
        expect(ball.vx).toBeCloseTo(initialVx + vx);
        expect(ball.vy).toBeCloseTo(-420);
      }
    } finally { physics.destroy(); }
  });

  it('keeps mirrored side kicks inside the existing impulse envelope', () => {
    expect(MANUAL_NUDGE.left.vx).toBe(-130);
    expect(MANUAL_NUDGE.right.vx).toBe(130);
    expect(MANUAL_NUDGE.up.vx).toBe(0);
    expect(NUDGE_COOLDOWN_SECONDS).toBe(1.6);
  });

  it('only enables manual nudging for eligible, live balls off cooldown', () => {
    const ball = { x: 200, y: 600 };
    expect(canManualNudge(true, 0, ball, false)).toBe(true);
    expect(canManualNudge(false, 0, ball, false)).toBe(false);
    expect(canManualNudge(true, 0.01, ball, false)).toBe(false);
    expect(canManualNudge(true, 0, { x: 450, y: 740 }, false)).toBe(false);
    expect(canManualNudge(true, 0, ball, true)).toBe(false);
    expect(canManualNudge(true, 0, { x: 200, y: TABLE_H + 35 }, false)).toBe(false);
  });
});

describe('automatic ball rescue', () => {
  const angles = [FLIPPER_UP_ANGLE, -FLIPPER_UP_ANGLE] as const;
  const nearLeft = { x: FLIPPER_LEFT_PIVOT.x + 15, y: FLIPPER_LEFT_PIVOT.y - 22, speed: 10 };
  const nearRight = { x: FLIPPER_RIGHT_PIVOT.x - 15, y: FLIPPER_RIGHT_PIVOT.y - 22, speed: 10 };

  it('does not dislodge a slow ball near either held flipper', () => {
    expect(isRescueCandidate(nearLeft, [true, false], angles, FLIPPER_BASE_LENGTH)).toBe(false);
    expect(isRescueCandidate(nearRight, [false, true], angles, FLIPPER_BASE_LENGTH)).toBe(false);
    expect(isRescueCandidate(nearLeft, [false, false], angles, FLIPPER_BASE_LENGTH)).toBe(true);
    expect(isRescueCandidate(nearRight, [false, false], angles, FLIPPER_BASE_LENGTH)).toBe(true);
  });

  it('still identifies a stalled ball away from held flippers, but not a moving or drained ball', () => {
    const ball = { x: 220, y: 550, speed: 10 };
    expect(isRescueCandidate(ball, [true, true], angles, FLIPPER_BASE_LENGTH)).toBe(true);
    expect(isRescueCandidate({ ...ball, speed: 120 }, [false, false], angles, FLIPPER_BASE_LENGTH)).toBe(false);
    expect(isRescueCandidate({ ...ball, y: TABLE_H + 1 }, [false, false], angles, FLIPPER_BASE_LENGTH)).toBe(false);
    expect(isRescueCandidate({ ...ball, x: 450 }, [false, false], angles, FLIPPER_BASE_LENGTH)).toBe(false);
  });

  it('chooses a deterministic kick toward the center', () => {
    expect(getRescueNudge(100)).toEqual({ vx: 160, vy: -650 });
    expect(getRescueNudge(347)).toEqual({ vx: -160, vy: -650 });
    expect(getRescueNudge(223.5)).toEqual({ vx: 0, vy: -650 });
  });
});
