import { DIVIDERS, FIXED_BUMPERS, tunnelPoint } from './features';
export type GameMode =
  | 'TITLE'
  | 'LOADOUT'
  | 'READY'
  | 'PLAYING'
  | 'STAGE_CLEAR'
  | 'SHOP'
  | 'PLACE'
  | 'PAUSED'
  | 'GAME_OVER';

export type BumperType = 's' | 'm' | 'c' | 'b' | 't';

export type UpgradeId =
  | 'base'
  | 'mult'
  | 'crit'
  | 'ball'
  | 'flipper'
  | 'gravity'
  | 'score_bumper'
  | 'mult_bumper'
  | 'crit_bumper'
  | 'boost_pad'
  | 'warp_tube';

export interface GridCell {
  col: number;
  row: number;
}

export interface BumperDef {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  type: BumperType;
  radius: number;
  angle?: number;
  pairId?: number;
  linkTag?: 'A' | 'B';
}

export interface WallSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isOrbit?: boolean;
  isDrainSlope?: boolean;
}

export interface OpponentDef {
  id: 'neon' | 'punk' | 'baron' | 'witch' | 'boss';
  name: string;
  accent: string;
  trait: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  accent: string;
  requiresSlot?: boolean;
}

export interface UpgradeOffer extends UpgradeDef {
  deltaText: string;
}

export interface AcquiredUpgrade {
  id: UpgradeId;
  name: string;
  count: number;
  accent: string;
}

export interface RunStats {
  peakCombo: number;
  totalCrits: number;
  totalHits: number;
  stageDamage: number;
  isNewBestStage: boolean;
  isNewBestScore: boolean;
}

export interface HudSnapshot {
  mode: GameMode;
  stage: number;
  isBoss: boolean;
  score: number;
  base: number;
  mult: number;
  combo: number;
  critChance: number;
  gravityScale: number;
  flipperLength: number;
  balls: number;
  maxBalls: number;
  hp: number;
  hpMax: number;
  opponent: OpponentDef;
  hitFlashSeq: number;
  lastDamage: number;
  lastWasCrit: boolean;
  upgrades: AcquiredUpgrade[];
  offers: UpgradeOffer[];
  bestStage: number;
  bestScore: number;
  savedStage: number | null;
  muted: boolean;
  ballInShooter: boolean;
  ballSaveActive: boolean;
  nudgeReady: boolean;
  plungerCharge: number;
  freeSlots: number;
  totalSlots: number;
  coins: number;
  stageCoinReward: number;
  starterPlacedCount: number;
  starterMaxItems: number;
  selectedShopType: BumperType | null;
  placingType: BumperType | null;
  arranging: boolean;
  hasSelectedBumper: boolean;
  pendingWarpPair: boolean;
  stats: RunStats;
}

export interface ModuleShopItem {
  type: BumperType;
  name: string;
  cost: number;
  accent: string;
  shortDesc: string;
}

export const STARTING_COINS = 320;
export const STARTER_MAX_ITEMS = 8;

export const MODULE_SHOP_ITEMS: ReadonlyArray<ModuleShopItem> = [
  {
    type: 's',
    name: 'Score Bumper',
    cost: 25,
    accent: '#2de3e8',
    shortDesc: '35 base dmg · cyan pop',
  },
  {
    type: 'c',
    name: 'Crit Bumper',
    cost: 30,
    accent: '#ffe14d',
    shortDesc: '28 base · guaranteed 2× crit',
  },
  {
    type: 'm',
    name: 'Mult Bumper',
    cost: 35,
    accent: '#ff9d3a',
    shortDesc: '18 base · +0.1 Mult per hit',
  },
  {
    type: 'b',
    name: 'Boost Pad',
    cost: 35,
    accent: '#38f59a',
    shortDesc: 'Launches ball fast into bumpers',
  },
  {
    type: 't',
    name: 'Teleporter',
    cost: 160,
    accent: '#c084fc',
    shortDesc: 'Place 2 linked teleport pads',
  },
];

export function getModuleCost(type: BumperType): number {
  return MODULE_SHOP_ITEMS.find((m) => m.type === type)?.cost ?? 25;
}

export function getModuleRadius(type: BumperType): number {
  if (type === 't') return 20;
  if (type === 'b') return 18;
  return BUMPER_RADIUS;
}

export function getBossesCleared(stage: number): number {
  return Math.max(0, Math.floor((stage - 1) / 5));
}

export function getModuleScaleForStage(stage: number): number {
  return Math.max(0.45, Math.pow(0.8, getBossesCleared(stage)));
}

export function getScaledModuleRadius(type: BumperType, stage: number): number {
  return Math.max(8, Math.round(getModuleRadius(type) * MODULE_SIZE * getModuleScaleForStage(stage)));
}

export function getMaxModulesForStage(stage: number): number {
  return MAX_MODULES + getBossesCleared(stage) * 6;
}

export function getModuleLabel(type: BumperType): string {
  switch (type) {
    case 's':
      return 'Score Bumper';
    case 'c':
      return 'Crit Bumper';
    case 'm':
      return 'Mult Bumper';
    case 'b':
      return 'Boost Pad';
    case 't':
      return 'Teleporter';
  }
}

export function getStageCoinReward(stage: number): number {
  const isBoss = stage % 5 === 0;
  return isBoss ? 80 + stage * 20 : 50 + stage * 12;
}

export const TABLE_W = 480;
export const TABLE_H = 820;
export const BALL_RADIUS = 10;

// Freeform Placement Box & Minimum Edge-to-Edge Spacing
export const PLACE_BOX = {
  x: 42,
  y: 146,
  w: 363,
  h: 354,
};
export const MIN_MODULE_GAP = 24; // > 1.2x ball diameter (20px) so ball never traps
export const MAX_MODULES = 24;

// Legacy grid constants kept for layout math compatibility
export const GRID_COLS = 5;
export const GRID_ROWS = 5;
export const GRID_CELL_W = 72;
export const GRID_CELL_H = 70;
export const GRID_CENTER_X = 223.5;
export const GRID_ORIGIN_X = PLACE_BOX.x;
export const GRID_ORIGIN_Y = PLACE_BOX.y;
export const BUMPER_RADIUS = 19;
/** Overall size of placeable modules on the deck. */
export const MODULE_SIZE = 0.65;
export const TOTAL_GRID_SLOTS = MAX_MODULES;

// Active Space Cadet triangular slingshot kickers (v0 -> v1 is the bouncy diagonal face)
export const SLINGSHOTS: ReadonlyArray<{
  side: 0 | 1;
  pts: ReadonlyArray<{ x: number; y: number }>;
}> = [
  // Outer edges stand parallel to the inlane dividers
  { side: 0, pts: [{ x: 56, y: 578 }, { x: 126, y: 664 }, { x: 56, y: 636 }] },
  { side: 1, pts: [{ x: 391, y: 578 }, { x: 321, y: 664 }, { x: 391, y: 636 }] },
];

// Iconic Upper-Left Raised Space Cadet Mini-Pinball Pod (fixed entry tube + live chamber + smooth curved ramp)
export const MINI_POD = {
  cx: 84,
  cy: 342,
  w: 46,
  h: 62,
  entry: { x: 84, y: 301, r: 8 },
  bumpers: [
    { x: 75, y: 331, r: 5 },
    { x: 94, y: 337, r: 5 },
    { x: 82, y: 356, r: 5 },
  ],
  // Exit tube drops the ball straight down the left wall into the outlane
  exitStart: { x: 66, y: 362 },
  exitCtrl: { x: 21, y: 380 },
  exitEnd: { x: 21, y: 440 },
};

export function getPodRampPoint(t: number): { x: number; y: number } {
  const u = 1 - t;
  return {
    x: u * u * MINI_POD.exitStart.x + 2 * u * t * MINI_POD.exitCtrl.x + t * t * MINI_POD.exitEnd.x,
    y: u * u * MINI_POD.exitStart.y + 2 * u * t * MINI_POD.exitCtrl.y + t * t * MINI_POD.exitEnd.y,
  };
}

export function getBoostAimAngle(x: number, y: number): number {
  // Aim smoothly toward upper-center bumper zone so boosts create wild self-sustaining rallies
  const tx = 223.5 + (223.5 - x) * 0.12;
  const ty = Math.min(y - 120, 175);
  return Math.atan2(ty - y, tx - x);
}

export function getBoostAngle(def: Pick<BumperDef, 'x' | 'y' | 'angle'>): number {
  return def.angle !== undefined ? def.angle : getBoostAimAngle(def.x, def.y);
}

export function gridCellToPos(col: number, row: number): { x: number; y: number } {
  return {
    x: GRID_ORIGIN_X + (col + 0.5) * GRID_CELL_W,
    y: GRID_ORIGIN_Y + (row + 0.5) * GRID_CELL_H,
  };
}

export function posToGridCell(x: number, y: number): GridCell | null {
  const col = Math.floor((x - GRID_ORIGIN_X) / GRID_CELL_W);
  const row = Math.floor((y - GRID_ORIGIN_Y) / GRID_CELL_H);
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return { col, row };
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function isBlockedByMiniPod(x: number, y: number, radius: number): boolean {
  const pad = radius + 8;
  const left = MINI_POD.cx - MINI_POD.w / 2 - pad;
  const right = MINI_POD.cx + MINI_POD.w / 2 + pad;
  // Also protect the dedicated pod entry tube above the box so players cannot block it
  const top = MINI_POD.entry.y - MINI_POD.entry.r - pad;
  const bottom = MINI_POD.cy + MINI_POD.h / 2 + pad;

  if (x >= left && x <= right && y >= top && y <= bottom) return true;

  // Keep the curved exit ramp clear along its entire arc
  const p0 = getPodRampPoint(0);
  const p1 = getPodRampPoint(0.5);
  const p2 = getPodRampPoint(1);
  if (
    distToSegment(x, y, p0.x, p0.y, p1.x, p1.y) < radius + 22 ||
    distToSegment(x, y, p1.x, p1.y, p2.x, p2.y) < radius + 22
  ) {
    return true;
  }

  // Keep the exit chute landing mouth right in front of the ramp clear
  if (Math.hypot(x - (MINI_POD.exitEnd.x + 14), y - (MINI_POD.exitEnd.y + 12)) < radius + 26) {
    return true;
  }

  return false;
}

export function isValidModulePlacement(
  x: number,
  y: number,
  radius: number,
  existing: ReadonlyArray<BumperDef>,
  ignoreId?: number | null
): {
  valid: boolean;
  reason: 'ok' | 'bounds' | 'arch' | 'pod' | 'spacing';
  conflict?: BumperDef;
} {
  const minX = PLACE_BOX.x + radius + 4;
  const maxX = PLACE_BOX.x + PLACE_BOX.w - radius - 4;
  const minY = PLACE_BOX.y + radius + 4;
  const maxY = PLACE_BOX.y + PLACE_BOX.h - radius - 4;

  if (x < minX || x > maxX || y < minY || y > maxY) {
    return { valid: false, reason: 'bounds' };
  }

  // Keep clear of the upper curved shooter inner wall so orbiting balls never clip a module
  if (y < ARCH_CENTER.y + 8) {
    const distArch = archDistance(x, y);
    if (distArch > SHOOTER_INNER_RADIUS - radius - 12) {
      return { valid: false, reason: 'arch' };
    }
  }

  const nearTunnel = Array.from({ length: 13 }, (_, i) => tunnelPoint(i / 12)).some(
    (p) => Math.hypot(x - p.x, y - p.y) < radius + 26,
  );
  const nearFixed = FIXED_BUMPERS.some((b) => Math.hypot(x - b.x, y - b.y) < radius + b.radius + 14);
  if (nearFixed || nearTunnel || DIVIDERS.some((d) => distToSegment(x, y, d.x1, d.y1, d.x2, d.y2) < radius + 22)) {
    return { valid: false, reason: 'pod' };
  }

  // Keep the mini-pinball pod and the exit chute/mouth completely unobstructed
  if (isBlockedByMiniPod(x, y, radius)) {
    return { valid: false, reason: 'pod' };
  }

  for (const other of existing) {
    if (ignoreId != null && other.id === ignoreId) continue;
    const minDist = radius + other.radius + MIN_MODULE_GAP;
    if (Math.hypot(x - other.x, y - other.y) < minDist) {
      return { valid: false, reason: 'spacing', conflict: other };
    }
  }

  return { valid: true, reason: 'ok' };
}

export const INITIAL_BUMPERS: ReadonlyArray<{ col: number; row: number; type: BumperType }> = [];

export const SHOOTER_SPAWN = { x: 453.5, y: 756 };

export const FLIPPER_LEFT_PIVOT = { x: 140, y: 725 };
export const FLIPPER_RIGHT_PIVOT = { x: 307, y: 725 };
export const FLIPPER_THICKNESS = 8;
export const FLIPPER_PIVOT_RADIUS = FLIPPER_THICKNESS + 2.2; // Exact half-width of flipper pivot & matching drain slope
export const FLIPPER_REST_ANGLE = Math.atan2(725 - 660, 140 - 10); // Exact drain slope angle (~0.4636 rad / 26.57°)
export const FLIPPER_UP_ANGLE = -0.55;
export const FLIPPER_MIN_GAP = BALL_RADIUS * 3;
export const FLIPPER_MAX_LENGTH =
  (FLIPPER_RIGHT_PIVOT.x - FLIPPER_LEFT_PIVOT.x - 2 * FLIPPER_THICKNESS - FLIPPER_MIN_GAP) /
  (2 * Math.cos(FLIPPER_REST_ANGLE));
export const FLIPPER_BASE_LENGTH = Math.min(58, FLIPPER_MAX_LENGTH);

// Curved top arch + concentric longer wrapping shooter track
export const ARCH_CENTER = { x: 240, y: 250 };
export const ARCH_RADIUS = 230;
export const SHOOTER_LANE_WIDTH = 33; // 437..470
export const SHOOTER_INNER_RADIUS = ARCH_RADIUS - SHOOTER_LANE_WIDTH; // 197
export const ARCH_SEGMENTS = 48;
/** 2 would be a circle; higher gives the flatter top and soft corners of an app icon. */
export const ARCH_SQUARENESS = 5;

export function archPoint(r: number, angle: number): { x: number; y: number } {
  const bend = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / ARCH_SQUARENESS);
  return { x: ARCH_CENTER.x + r * bend(Math.cos(angle)), y: ARCH_CENTER.y + r * bend(Math.sin(angle)) };
}

/** Distance from the arch centre in the same shape: equals r everywhere on archPoint(r, a). */
export function archDistance(x: number, y: number): number {
  const n = ARCH_SQUARENESS;
  return (Math.abs(x - ARCH_CENTER.x) ** n + Math.abs(y - ARCH_CENTER.y) ** n) ** (1 / n);
}
export const SHOOTER_CURVE_SEGMENTS = 22;
// Inner shooter curve wraps counter-clockwise from 2π (right side) over the top to 1.38π (left of top center)
export const SHOOTER_EXIT_ANGLE = Math.PI * 1.47;

/** Where the inner lane wall stops, directly below the outer end, so the gate stands upright. */
export const SHOOTER_INNER_EXIT_ANGLE =
  2 * Math.PI -
  Math.acos(-((ARCH_RADIUS / SHOOTER_INNER_RADIUS) ** (ARCH_SQUARENESS / 2)) * Math.abs(Math.cos(SHOOTER_EXIT_ANGLE)));

export const SLIDER_GATE: WallSeg = {
  // Outer point (retracted pocket on outer arch) -> Inner point (tip of curved shooter divider)
  x1: archPoint(ARCH_RADIUS, SHOOTER_EXIT_ANGLE).x,
  y1: archPoint(ARCH_RADIUS, SHOOTER_EXIT_ANGLE).y,
  x2: archPoint(SHOOTER_INNER_RADIUS, SHOOTER_INNER_EXIT_ANGLE).x,
  y2: archPoint(SHOOTER_INNER_RADIUS, SHOOTER_INNER_EXIT_ANGLE).y,
};

export function buildTableWalls(): WallSeg[] {
  const walls: WallSeg[] = [
    // Outer left wall & drain slopes (matched in width & top rolling surface to flippers)
    { x1: 10, y1: 250, x2: 10, y2: 660 },
    { x1: 10, y1: 660, x2: 140, y2: 725, isDrainSlope: true },
    { x1: 437, y1: 660, x2: 307, y2: 725, isDrainSlope: true },
    // Shooter lane straight inner wall (extended smoothly up to curve start y=250)
    { x1: 437, y1: 250, x2: 437, y2: 780, isOrbit: true },
    // Shooter lane floor & right outer wall
    { x1: 437, y1: 780, x2: 470, y2: 780 },
    { x1: 470, y1: 250, x2: 470, y2: 780, isOrbit: true },
    ...DIVIDERS,
  ];

  // Outer semicircular arch
  for (let i = 0; i < ARCH_SEGMENTS; i++) {
    const a = Math.PI + (Math.PI * i) / ARCH_SEGMENTS;
    const b = Math.PI + (Math.PI * (i + 1)) / ARCH_SEGMENTS;
    const isOrbit = a >= SHOOTER_EXIT_ANGLE - 0.05;
    walls.push({
      x1: archPoint(ARCH_RADIUS, a).x,
      y1: archPoint(ARCH_RADIUS, a).y,
      x2: archPoint(ARCH_RADIUS, b).x,
      y2: archPoint(ARCH_RADIUS, b).y,
      isOrbit,
    });
  }

  // Concentric inner curved wrapping shooter wall (from 2π up & over to SHOOTER_EXIT_ANGLE)
  const startAngle = Math.PI * 2;
  for (let i = 0; i < SHOOTER_CURVE_SEGMENTS; i++) {
    const t0 = i / SHOOTER_CURVE_SEGMENTS;
    const t1 = (i + 1) / SHOOTER_CURVE_SEGMENTS;
    const a = startAngle + (SHOOTER_INNER_EXIT_ANGLE - startAngle) * t0;
    const b = startAngle + (SHOOTER_INNER_EXIT_ANGLE - startAngle) * t1;
    walls.push({
      x1: archPoint(SHOOTER_INNER_RADIUS, a).x,
      y1: archPoint(SHOOTER_INNER_RADIUS, a).y,
      x2: archPoint(SHOOTER_INNER_RADIUS, b).x,
      y2: archPoint(SHOOTER_INNER_RADIUS, b).y,
      isOrbit: true,
    });
  }

  return walls;
}

export const OPPONENTS: ReadonlyArray<OpponentDef> = [
  {
    id: 'neon',
    name: 'Neon Challenger',
    accent: '#2de3e8',
    trait: 'Gravity climbs 3% each stage.',
  },
  {
    id: 'punk',
    name: 'Pixel Punk',
    accent: '#ff7a3a',
    trait: 'Gravity climbs 3% each stage.',
  },
  {
    id: 'baron',
    name: 'Chrome Baron',
    accent: '#e5383b',
    trait: 'Gravity climbs 3% each stage.',
  },
  {
    id: 'witch',
    name: 'Tilt Witch',
    accent: '#ffb347',
    trait: 'Gravity climbs 3% each stage.',
  },
];

export const BOSS_OPPONENT: OpponentDef = {
  id: 'boss',
  name: 'Arcade Rival',
  accent: '#ffe14d',
  trait: 'Boss stage: 1.5× HP and faster fall.',
};

export const UPGRADE_CATALOG: ReadonlyArray<UpgradeDef> = [
  {
    id: 'base',
    name: '+12 Base',
    description: 'Every bumper hit scores 12 more before multipliers.',
    accent: '#2de3e8',
  },
  {
    id: 'mult',
    name: '+0.3 Mult',
    description: 'Permanent multiplier boost for the rest of the run.',
    accent: '#ffb347',
  },
  {
    id: 'crit',
    name: '+15% Crit',
    description: 'Critical hits deal double damage and burst sparks.',
    accent: '#ffe14d',
  },
  {
    id: 'ball',
    name: '+1 Ball',
    description: 'Adds one extra ball to every remaining stage.',
    accent: '#edf0ff',
  },
  {
    id: 'flipper',
    name: 'Big Flippers',
    description: 'Extends both flippers 12% closer to the center gap.',
    accent: '#7ce8ff',
  },
  {
    id: 'gravity',
    name: 'Slow Gravity',
    description: 'Reduces table gravity by 10% for longer rallies.',
    accent: '#a78bfa',
  },
  {
    id: 'score_bumper',
    name: 'Score Bumper',
    description: 'Place a cyan Score bumper freely inside the playfield box.',
    accent: '#2de3e8',
    requiresSlot: true,
  },
  {
    id: 'mult_bumper',
    name: 'Mult Bumper',
    description: 'Place an amber +0.1 Mult bumper freely inside the box.',
    accent: '#ff7a3a',
    requiresSlot: true,
  },
  {
    id: 'crit_bumper',
    name: 'Crit Bumper',
    description: 'Place a gold lightning bumper that always deals 2× crit hits.',
    accent: '#ffe14d',
    requiresSlot: true,
  },
  {
    id: 'boost_pad',
    name: 'Boost Pad',
    description: 'Accelerates the ball across the bumper cluster at hyperspeed.',
    accent: '#38f59a',
    requiresSlot: true,
  },
  {
    id: 'warp_tube',
    name: 'Teleporter Pair',
    description: 'Place 2 linked warp pads that teleport the ball across the table.',
    accent: '#c084fc',
    requiresSlot: true,
  },
];

export function getOpponentForStage(stage: number): { opponent: OpponentDef; isBoss: boolean } {
  const isBoss = stage % 5 === 0;
  if (isBoss) {
    return { opponent: BOSS_OPPONENT, isBoss: true };
  }
  return { opponent: OPPONENTS[(stage - 1) % OPPONENTS.length], isBoss: false };
}

export function getStageHp(stage: number): number {
  const isBoss = stage % 5 === 0;
  return Math.round((2000 * Math.pow(1.3, stage - 1) * (isBoss ? 1.5 : 1)) / 50) * 50;
}
