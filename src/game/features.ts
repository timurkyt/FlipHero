/** Fixed table features: the rocket tunnel and the reflector walls. */
export const TUNNEL = {
  mouth: { x: 414, y: 330 },
  c1: { x: 421, y: 240 },
  c2: { x: 420, y: 122 },
  exit: { x: 372, y: 104 },
  catchRadius: 18,
  seconds: 0.42,
};

export function tunnelPoint(t: number): { x: number; y: number } {
  const u = 1 - t;
  const mix = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  const { mouth, c1, c2, exit } = TUNNEL;
  return { x: mix(mouth.x, c1.x, c2.x, exit.x), y: mix(mouth.y, c1.y, c2.y, exit.y) };
}

/** Only a ball travelling upward near the mouth is taken in. */
export function entersTunnel(b: { x: number; y: number; vy: number }): boolean {
  return b.vy < -40 && Math.hypot(b.x - TUNNEL.mouth.x, b.y - TUNNEL.mouth.y) < TUNNEL.catchRadius;
}

/** Inlane guides, mirrored around the middle of the playfield (x = 223.5). */
export const DIVIDERS = [32.5, 414.5].map((x) => ({ x1: x, y1: 578, x2: x, y2: 636 }));

/** Orange bumpers bolted to the table. Negative ids keep them apart from placed modules. */
export const FIXED_BUMPERS = [
  { id: -1, x: 185, y: 86 },
  { id: -2, x: 256, y: 84 },
  { id: -3, x: 224, y: 141 },
].map((b) => ({ ...b, col: 0, row: 0, type: 's' as const, radius: 18 }));
/** Score relative to a placed score bumper. */
export const FIXED_BUMPER_BONUS = 1.1;
