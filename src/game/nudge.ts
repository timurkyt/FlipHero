import {
  BALL_RADIUS,
  FLIPPER_LEFT_PIVOT,
  FLIPPER_PIVOT_RADIUS,
  FLIPPER_RIGHT_PIVOT,
  TABLE_H,
} from './types';

export type NudgeDirection = 'left' | 'up' | 'right';
type Point = { x: number; y: number };
type BallMotion = Point & { speed: number };

// Preserve the prototype's upward kick and lateral envelope, but make the
// direction a player choice instead of a random number.
export const NUDGE_COOLDOWN_SECONDS = 1.6;
export const RESCUE_DELAY_SECONDS = 1.2;
export const MANUAL_NUDGE = {
  left: { vx: -130, vy: -420 },
  up: { vx: 0, vy: -420 },
  right: { vx: 130, vy: -420 },
} as const;

export const FLIPPER_KEYS = [
  ['ArrowLeft', 'KeyZ'],
  ['ArrowRight', 'KeyM'],
] as const;

export function getNudgeDirection(code: string): NudgeDirection | undefined {
  switch (code) {
    case 'KeyA': return 'left';
    case 'KeyW':
    case 'ArrowUp': return 'up';
    case 'KeyD': return 'right';
    default: return undefined;
  }
}

export function canManualNudge(
  playing: boolean,
  cooldown: number,
  ball: Point,
  inSpecialRoute: boolean,
): boolean {
  return playing && cooldown <= 0 && !inSpecialRoute && ball.x <= 437 && ball.y <= TABLE_H + 34;
}

function isNearFlipper(ball: Point, pivot: Point, angle: number, dir: 1 | -1, length: number): boolean {
  const dx = dir * Math.cos(angle) * length;
  const dy = dir * Math.sin(angle) * length;
  const t = Math.max(0, Math.min(1, ((ball.x - pivot.x) * dx + (ball.y - pivot.y) * dy) / (length * length)));
  const x = pivot.x + t * dx;
  const y = pivot.y + t * dy;
  // Conservative contact margin: do not automatically dislodge a ball
  // touching or settling against an intentionally held flipper.
  return Math.hypot(ball.x - x, ball.y - y) <= BALL_RADIUS + FLIPPER_PIVOT_RADIUS + 4;
}

export function isRescueCandidate(
  ball: BallMotion,
  held: readonly [boolean, boolean],
  angles: readonly [number, number],
  length: number,
): boolean {
  if (ball.x >= 437 || ball.y <= 450 || ball.y > TABLE_H || ball.speed >= 120) return false;
  if (held[0] && isNearFlipper(ball, FLIPPER_LEFT_PIVOT, angles[0], 1, length)) return false;
  if (held[1] && isNearFlipper(ball, FLIPPER_RIGHT_PIVOT, angles[1], -1, length)) return false;
  return true;
}

export function getRescueNudge(x: number): { vx: number; vy: number } {
  const center = (FLIPPER_LEFT_PIVOT.x + FLIPPER_RIGHT_PIVOT.x) / 2;
  return { vx: x < center ? 160 : x > center ? -160 : 0, vy: -650 };
}
