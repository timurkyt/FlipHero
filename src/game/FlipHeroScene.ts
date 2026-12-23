import Phaser from 'phaser';
import { FIXED_BUMPERS, FIXED_BUMPER_BONUS, entersTunnel, TUNNEL, tunnelPoint } from './features';
import { drawOrangeBumper, drawTube, drawPortal, drawPlunger, drawFeatures, drawChamber, drawPixelBumper, drawPixelFlipper } from './pixelMachine';
import { paintModuleTextures } from './moduleTextures';
import { paintBackdrop, paintSlingshots } from './pixelBackdrop';
import { mergeRecords } from './records';
import { readRun, writeRun } from './runSave';
import { ArcadeAudio } from './audio';
import { PinballPhysics } from './physics';
import {
  canManualNudge, FLIPPER_KEYS, getNudgeDirection, getRescueNudge,
  isRescueCandidate, MANUAL_NUDGE, NUDGE_COOLDOWN_SECONDS,
  RESCUE_DELAY_SECONDS, type NudgeDirection,
} from './nudge';
import {
  archPoint,
  ARCH_RADIUS,
  BALL_RADIUS,
  BUMPER_RADIUS,
  FLIPPER_BASE_LENGTH,
  FLIPPER_LEFT_PIVOT,
  FLIPPER_MAX_LENGTH,
  FLIPPER_PIVOT_RADIUS,
  FLIPPER_RIGHT_PIVOT,
  FLIPPER_THICKNESS,
  MIN_MODULE_GAP,
  MINI_POD,
  PLACE_BOX,
  SHOOTER_EXIT_ANGLE,
  SHOOTER_INNER_EXIT_ANGLE,
  SHOOTER_INNER_RADIUS,
  SLIDER_GATE,
  SLINGSHOTS,
  STARTER_MAX_ITEMS,
  STARTING_COINS,
  TABLE_H,
  TABLE_W,
  UPGRADE_CATALOG,
  buildTableWalls,
  getBoostAimAngle,
  getBoostAngle,
  getBossesCleared,
  getMaxModulesForStage,
  getModuleCost,
  getModuleLabel,
  getOpponentForStage,
  getPodRampPoint,
  getScaledModuleRadius,
  getStageCoinReward,
  getStageHp,
  isValidModulePlacement,
  type AcquiredUpgrade,
  type BumperDef,
  type BumperType,
  type GameMode,
  type HudSnapshot,
  type UpgradeDef,
  type UpgradeId,
  type UpgradeOffer,
} from './types';

const BEST_STAGE_KEY = 'fh-best-stage';
const BEST_SCORE_KEY = 'fh-best-score';
const LEGACY_BEST_KEY = 'fh-best';

interface BumperVisual {
  def: BumperDef;
  container: Phaser.GameObjects.Container;
  halo: Phaser.GameObjects.Image;
  cap: Phaser.GameObjects.Image;
  flash: Phaser.GameObjects.Arc;
  pulse: number;
}

interface FloatingTextItem {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface ShockRing {
  sprite: Phaser.GameObjects.Image;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

/** Canvas-arc replacement that follows the squared-off cabinet top. */
function traceArch(ctx: CanvasRenderingContext2D, r: number, from: number, to: number): void {
  for (let i = 0; i <= 48; i++) {
    const p = archPoint(r, from + ((to - from) * i) / 48);
    ctx.lineTo(p.x, p.y);
  }
}

export class FlipHeroScene extends Phaser.Scene {
  private onSnapshot: (snap: HudSnapshot) => void;
  private audio = new ArcadeAudio();
  private physicsEngine!: PinballPhysics;

  // Game State
  private mode: GameMode = 'TITLE';
  private previousMode: GameMode = 'PLAYING';
  private stage = 1;
  private score = 0;
  private coins = STARTING_COINS;
  private stageCoinReward = 0;
  private base = 0;
  private mult = 1;
  private combo = 1;
  private idleTime = 0;
  private critChance = 0.1;
  private maxBalls = 3;
  private balls = 3;
  private gravityMult = 1;
  private flipperLength = FLIPPER_BASE_LENGTH;
  private hp = 2000;
  private hpMax = 2000;
  private nextBumperId = 1;
  private bumpers: BumperDef[] = [];
  private acquiredMap = new Map<UpgradeId, { def: UpgradeDef; count: number }>();
  private currentOffers: UpgradeOffer[] = [];
  private hitFlashSeq = 0;
  private lastDamage = 0;
  private lastWasCrit = false;

  // Freeform Loadout, Placement & Rearrange State
  private selectedShopType: BumperType | null = 's';
  private placingType: BumperType | null = null;
  private pendingUpgradeId: UpgradeId | null = null;
  private arranging = false;
  private selectedBumperId: number | null = null;
  private hoveredPos: { x: number; y: number } | null = null;
  private boostPreviewAngle: number | null = null;
  private wheelAccum = 0;
  private lastWheelSound = 0;
  private nextWarpPairId = 1;
  private pendingWarpPairId: number | null = null;
  private lastScaleTier = 0;
  private teleportArcs: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    life: number;
    maxLife: number;
    color: number;
  }> = [];

  // Live Space Cadet Mini-Pinball Pod State (triggered when ball enters a Warp Tube)
  private miniPodState: {
    phase: 'off' | 'bounce' | 'ramp';
    bx: number;
    by: number;
    vx: number;
    vy: number;
    timer: number;
    hits: number;
    bumperPulse: [number, number, number];
    rampT: number;
    sourceTubeId: number;
  } = {
    phase: 'off',
    bx: MINI_POD.cx,
    by: MINI_POD.cy + 20,
    vx: 0,
    vy: 0,
    timer: 0,
    hits: 0,
    bumperPulse: [0, 0, 0],
    rampT: 0,
    sourceTubeId: -1,
  };

  // Records & Run Stats
  private bestStage = 1;
  private bestScore = 0;
  private peakCombo = 1;
  private totalCrits = 0;
  private totalHits = 0;
  private stageDamage = 0;
  private isNewBestStage = false;
  private isNewBestScore = false;
  private tunnelT: number | null = null;
  private fixedPulse = new Map<number, number>();
  private savedStage: number | null = readRun()?.stage ?? null;

  // Input State
  private keysDown = new Set<string>();
  private touchFlippers = new Map<number, 0 | 1>();
  private extLeftPressed = false;
  private extRightPressed = false;
  private prevLeftDown = false;
  private prevRightDown = false;
  private plungerHeld = false;
  private plungerCharge = 0;
  private plungerReleaseBounce = 0;

  // Timers & Juice
  private hitstopTimer = 0;
  private stageClearTimer = 0;
  private stillTimer = 0;
  private ballSaveTimer = 0;
  private ballSaveAvailable = true;
  private nudgeCooldown = 0;
  private gateFlash = 0;
  private sliderProgress = 0;
  private flipperFlash: [number, number] = [0, 0];
  private slingshotFlash: [number, number] = [0, 0];
  private screenFlashAlpha = 0;
  private ambientTime = 0;
  private snapshotAccum = 0;
  private lastLeftFlipSound = 0;
  private lastRightFlipSound = 0;

  // Visual Objects
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private flipperGfx!: Phaser.GameObjects.Graphics;
  private podGfx!: Phaser.GameObjects.Graphics;
  private ballSprite!: Phaser.GameObjects.Image;
  private ballShadow!: Phaser.GameObjects.Image;
  private trailSprites: Phaser.GameObjects.Image[] = [];
  private trailHistory: Array<{ x: number; y: number }> = [];
  private bumperVisuals = new Map<number, BumperVisual>();
  private sparkEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private dotEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private ambientEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private screenFlashRect!: Phaser.GameObjects.Rectangle;
  private floatingTexts: FloatingTextItem[] = [];
  private shockRings: ShockRing[] = [];
  private archBulbs: Array<{ x: number; y: number; dot: Phaser.GameObjects.Arc; angle: number }> = [];
  private launchHintText!: Phaser.GameObjects.Text;
  private comboCalloutText!: Phaser.GameObjects.Text;
  private lastComboTier = 1;
  private tableWalls = buildTableWalls();

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundBlur: () => void;
  private boundWheel: (e: WheelEvent) => void;

  constructor(onSnapshot: (snap: HudSnapshot) => void) {
    super('FlipHeroScene');
    this.onSnapshot = onSnapshot;
    this.loadRecords();

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundBlur = this.handleWindowBlur.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
  }

  private loadRecords(): void {
    try {
      const legacy = Number(localStorage.getItem(LEGACY_BEST_KEY) || 1);
      const savedStage = Number(localStorage.getItem(BEST_STAGE_KEY) || legacy || 1);
      const savedScore = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
      this.bestStage = Number.isFinite(savedStage) && savedStage >= 1 ? savedStage : 1;
      this.bestScore = Number.isFinite(savedScore) && savedScore >= 0 ? savedScore : 0;
    } catch {
      this.bestStage = 1;
      this.bestScore = 0;
    }
  }

  private saveRecords(): void {
    try {
      localStorage.setItem(BEST_STAGE_KEY, String(this.bestStage));
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    } catch {
      // ignore storage errors
    }
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#090c1d');
    this.generateTextures();

    // Rich Art-Deco lacquered playfield background
    this.add.image(TABLE_W / 2, TABLE_H / 2, 'playfield-bg').setDepth(0);

    // Subtle drifting warm-gold & cyan dust motes catching marquee light
    this.ambientEmitter = this.add.particles(0, 0, 'particle-dot', {
      x: { min: 30, max: 420 },
      y: { min: 70, max: 760 },
      lifespan: 4600,
      speedY: { min: -13, max: -4 },
      speedX: { min: -6, max: 6 },
      scale: { start: 0.2, end: 0 },
      alpha: { start: 0.24, end: 0 },
      tint: [0xffd27a, 0x2de3e8, 0xc7d2fe],
      frequency: 280,
      quantity: 1,
    });
    this.ambientEmitter.setDepth(1);

    this.gridGfx = this.add.graphics().setDepth(2);
    this.dynamicGfx = this.add.graphics().setDepth(3);

    // Warm marquee arch & curved shooter orbit bulbs
    const bulbCount = 16;
    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 0.5) / bulbCount;
      const angle = Math.PI + Math.PI * t;
      const isOrbit = angle >= SHOOTER_EXIT_ANGLE;
      const rBulb = isOrbit
        ? (ARCH_RADIUS + SHOOTER_INNER_RADIUS) / 2
        : ARCH_RADIUS - 14;
      const { x: bx, y: by } = archPoint(rBulb, angle);
      const dot = this.add.circle(bx, by, isOrbit ? 2.7 : 3.6, 0xffd27a, 0.35).setDepth(3);
      this.archBulbs.push({ x: bx, y: by, dot, angle });
    }

    // Sleek, short dynamic ball trail pool
    for (let i = 0; i < 9; i++) {
      const tr = this.add.image(0, 0, 'particle-dot').setDepth(5).setVisible(false);
      tr.setBlendMode(Phaser.BlendModes.ADD);
      this.trailSprites.push(tr);
    }

    this.flipperGfx = this.add.graphics().setDepth(7);
    this.podGfx = this.add.graphics().setDepth(11);

    this.ballShadow = this.add
      .image(0, 0, 'ball-shadow')
      .setDepth(6)
      .setScale(0.56)
      .setAlpha(0.58);
    this.ballSprite = this.add
      .image(0, 0, 'ball')
      .setDepth(8)
      .setDisplaySize(BALL_RADIUS * 2.15, BALL_RADIUS * 2.15);

    this.sparkEmitter = this.add.particles(0, 0, 'particle-spark', {
      emitting: false,
      lifespan: { min: 220, max: 480 },
      speed: { min: 90, max: 320 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 1, end: 0 },
      gravityY: 320,
      rotate: { min: 0, max: 360 },
      blendMode: 'ADD',
    });
    this.sparkEmitter.setDepth(10);

    this.dotEmitter = this.add.particles(0, 0, 'particle-dot', {
      emitting: false,
      lifespan: { min: 260, max: 620 },
      speed: { min: 40, max: 220 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.65, end: 0 },
      alpha: { start: 0.9, end: 0 },
      blendMode: 'ADD',
    });
    this.dotEmitter.setDepth(9);

    this.launchHintText = this.add
      .text(223.5, 578, 'SPACE OR TAP TO LAUNCH', {
        fontFamily: '"Barlow Condensed", sans-serif',
        fontSize: '20px',
        fontStyle: '700',
        color: '#ffe8b8',
        stroke: '#080b18',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);

    this.comboCalloutText = this.add
      .text(223.5, 616, '', {
        fontFamily: '"Barlow Condensed", sans-serif',
        fontSize: '28px',
        fontStyle: '800',
        color: '#ffb347',
        stroke: '#090d1f',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(12)
      .setAlpha(0);

    this.screenFlashRect = this.add
      .rectangle(TABLE_W / 2, TABLE_H / 2, TABLE_W, TABLE_H, 0xfff3d1, 0)
      .setDepth(20);

    this.physicsEngine = new PinballPhysics();
    this.resetWorldObjectsForTitle();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.mode === 'PLACE' || this.mode === 'LOADOUT' || this.arranging) {
        this.hoveredPos = { x: pointer.x, y: pointer.y };
      } else {
        this.hoveredPos = null;
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio.unlock();

      if (this.mode === 'LOADOUT') {
        this.handleLoadoutClick(pointer.x, pointer.y);
        return;
      }

      if (this.mode === 'PLACE') {
        this.placeUpgradeBumperAt(pointer.x, pointer.y);
        return;
      }

      if (this.arranging && this.mode === 'READY') {
        this.handleArrangeClick(pointer.x, pointer.y);
        return;
      }

      if (this.mode !== 'READY' && this.mode !== 'PLAYING') return;

      const x = pointer.x;
      if (this.physicsEngine.isBallInShooter() && x > 400) {
        this.plungerHeld = true;
        return;
      }

      const side: 0 | 1 = x < 224 ? 0 : 1;
      this.touchFlippers.set(pointer.id, side);
      if (this.mode === 'READY' && this.physicsEngine.isBallInShooter()) {
        this.triggerLaunch(0.92);
      }
    });

    const releasePointer = (pointer: Phaser.Input.Pointer) => {
      this.touchFlippers.delete(pointer.id);
      if (this.plungerHeld && this.physicsEngine.isBallInShooter()) {
        const power = 0.4 + 0.6 * this.plungerCharge;
        this.plungerHeld = false;
        this.triggerLaunch(power);
      }
    };
    this.input.on('pointerup', releasePointer);
    this.input.on('pointerupoutside', releasePointer);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    const onPageHide = () => this.commitRecords();
    window.addEventListener('pagehide', onPageHide);
    this.events.once('destroy', () => window.removeEventListener('pagehide', onPageHide));
    const canvas = this.game.canvas;
    canvas.addEventListener('wheel', this.boundWheel, { passive: false });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.boundKeyDown);
      window.removeEventListener('keyup', this.boundKeyUp);
      window.removeEventListener('blur', this.boundBlur);
      canvas.removeEventListener('wheel', this.boundWheel);
      this.physicsEngine.destroy();
    });

    this.emitSnapshot(true);
  }

  // ---- Hand-crafted Procedural Space Cadet Sci-Fi Playfield & Bumper Textures ----

  private generateTextures(): void {
    if (!this.textures.exists('playfield-bg')) {
      const tex = this.textures.createCanvas('playfield-bg', TABLE_W, TABLE_H)!;
      const ctx = tex.getContext();

      // 1. Deep cosmic slate-blue & indigo lacquered playfield base
      const bg = ctx.createLinearGradient(0, 0, 0, TABLE_H);
      bg.addColorStop(0, '#1e274b');
      bg.addColorStop(0.28, '#172146');
      bg.addColorStop(0.68, '#101835');
      bg.addColorStop(1, '#090e21');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, TABLE_W, TABLE_H);

      // Clip interior art to main playfield chamber
      ctx.save();
      ctx.beginPath();
      traceArch(ctx, ARCH_RADIUS - 3, Math.PI, Math.PI * 2);
      ctx.lineTo(437, 660);
      ctx.lineTo(307, 725);
      ctx.lineTo(307, 820);
      ctx.lineTo(140, 820);
      ctx.lineTo(140, 725);
      ctx.lineTo(10, 660);
      ctx.closePath();
      ctx.clip();

      paintBackdrop(ctx, TABLE_W, TABLE_H);

      paintSlingshots(ctx);

      ctx.restore();

      // 14. Recessed gunmetal & warm-russet shooter lane track (matches physics coordinates)
      ctx.save();
      const laneGrad = ctx.createLinearGradient(437, 250, 470, 780);
      laneGrad.addColorStop(0, '#3a1d24');
      laneGrad.addColorStop(0.28, '#191322');
      laneGrad.addColorStop(0.68, '#2c1e1e');
      laneGrad.addColorStop(1, '#11131e');
      ctx.fillStyle = laneGrad;
      ctx.beginPath();
      ctx.rect(437, 250, 33, 530);
      traceArch(ctx, ARCH_RADIUS, Math.PI * 2, SHOOTER_EXIT_ANGLE);
      traceArch(ctx, SHOOTER_INNER_RADIUS, SHOOTER_INNER_EXIT_ANGLE, Math.PI * 2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(206, 134, 92, 0.14)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(453.5, 760);
      ctx.lineTo(453.5, 250);
      traceArch(ctx, (ARCH_RADIUS + SHOOTER_INNER_RADIUS) / 2, Math.PI * 2, SHOOTER_EXIT_ANGLE);
      ctx.stroke();

      // Yellow/crimson painted guide markers inside lower shooter chute
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = 'rgba(218, 56, 68, 0.35)';
        ctx.fillRect(462, 680 + i * 18, 5, 10);
      }
      ctx.restore();

      // Subtle crimson drain trough glow
      const drainGlow = ctx.createRadialGradient(223.5, 814, 10, 223.5, 814, 128);
      drainGlow.addColorStop(0, 'rgba(220, 48, 58, 0.32)');
      drainGlow.addColorStop(1, 'rgba(9, 14, 33, 0)');
      ctx.fillStyle = drainGlow;
      ctx.fillRect(100, 700, 246, 120);

      tex.refresh();
    }

    // Standout molten-gold / solar-amber pinball for unmistakable contrast against the blue/violet deck
    if (!this.textures.exists('ball')) {
      const tex = this.textures.createCanvas('ball', 64, 64)!;
      const ctx = tex.getContext();
      // Crisp dark rim border so the bright gold pops against every surface
      ctx.fillStyle = '#4f1200';
      ctx.beginPath();
      ctx.arc(32, 32, 30, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createRadialGradient(22, 18, 2, 32, 32, 29);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.24, '#fff176');
      grad.addColorStop(0.58, '#ffae19');
      grad.addColorStop(0.86, '#ff5900');
      grad.addColorStop(1, '#9c2200');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(32, 32, 27.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.96)';
      ctx.beginPath();
      ctx.ellipse(21, 18, 8.5, 5, -0.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 240, 130, 0.55)';
      ctx.beginPath();
      ctx.ellipse(41, 46, 6.5, 2.5, -0.5, 0, Math.PI * 2);
      ctx.fill();

      tex.refresh();
    }

    if (!this.textures.exists('ball-shadow')) {
      const tex = this.textures.createCanvas('ball-shadow', 48, 48)!;
      const ctx = tex.getContext();
      const g = ctx.createRadialGradient(24, 24, 2, 24, 24, 22);
      g.addColorStop(0, 'rgba(0,0,0,0.68)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 48, 48);
      tex.refresh();
    }

    // 3 Retro Space Cadet Domed Mushroom Pop Bumper Caps + 2 Special Modules (Boost Pad & Warp Tube)
    paintModuleTextures(this.textures);

    if (!this.textures.exists('particle-dot')) {
      const tex = this.textures.createCanvas('particle-dot', 32, 32)!;
      const ctx = tex.getContext();
      const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.4, 'rgba(255,255,255,0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
      tex.refresh();
    }

    if (!this.textures.exists('particle-spark')) {
      const tex = this.textures.createCanvas('particle-spark', 28, 28)!;
      const ctx = tex.getContext();
      ctx.translate(14, 14);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(4.2, -3.2);
      ctx.lineTo(13, 0);
      ctx.lineTo(4.2, 3.2);
      ctx.lineTo(0, 13);
      ctx.lineTo(-4.2, 3.2);
      ctx.lineTo(-13, 0);
      ctx.lineTo(-4.2, -3.2);
      ctx.closePath();
      ctx.fill();
      tex.refresh();
    }

    if (!this.textures.exists('particle-ring')) {
      const tex = this.textures.createCanvas('particle-ring', 96, 96)!;
      const ctx = tex.getContext();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(48, 48, 42, 0, Math.PI * 2);
      ctx.stroke();
      tex.refresh();
    }
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }




  private resetWorldObjectsForTitle(): void {
    this.bumpers = [];
    this.nextBumperId = 1;
    this.selectedShopType = 's';
    this.placingType = null;
    this.pendingUpgradeId = null;
    this.arranging = false;
    this.selectedBumperId = null;
    this.hoveredPos = null;
    this.boostPreviewAngle = null;
    this.nextWarpPairId = 1;
    this.pendingWarpPairId = null;
    this.lastScaleTier = 0;
    this.teleportArcs.length = 0;
    this.sliderProgress = 0;
    this.miniPodState.phase = 'off';
    this.ballSprite.setVisible(true);
    this.ballShadow.setVisible(true);
    this.physicsEngine.setBallSuspended(false);
    this.physicsEngine.syncBumpers(this.bumpers);
    this.physicsEngine.setFlipperLength(FLIPPER_BASE_LENGTH);
    this.physicsEngine.spawnBall();
    this.rebuildBumperVisuals();
  }

  private rebuildBumperVisuals(): void {
    const activeIds = new Set(this.bumpers.map((b) => b.id));
    for (const [id, vis] of this.bumperVisuals.entries()) {
      if (!activeIds.has(id)) {
        vis.container.destroy();
        this.bumperVisuals.delete(id);
      }
    }

    for (const def of this.bumpers) {
      const existing = this.bumperVisuals.get(def.id);
      if (existing) {
        existing.def = def;
        existing.container.setPosition(def.x, def.y);
        existing.halo.setDisplaySize(def.radius * 2.6, def.radius * 2.6);
        existing.cap.setDisplaySize(def.radius * 2.15, def.radius * 2.15);
        existing.flash.setRadius(def.radius + 1);
        if (def.type === 'b') {
          existing.cap.setRotation(getBoostAngle(def));
        }
        continue;
      }

      const color =
        def.type === 's'
          ? 0x2de3e8
          : def.type === 'm'
            ? 0xff8a36
            : def.type === 'c'
              ? 0xffe14d
              : def.type === 'b'
                ? 0x38f59a
                : this.getTeleporterColor(def.pairId);
      const texKey =
        def.type === 's'
          ? 'bumper-s'
          : def.type === 'm'
            ? 'bumper-m'
            : def.type === 'c'
              ? 'bumper-c'
              : def.type === 'b'
                ? 'bumper-b'
                : 'bumper-t';

      const halo = this.add
        .image(0, 0, 'particle-dot')
        .setDisplaySize(def.radius * 2.6, def.radius * 2.6)
        .setTint(color)
        .setAlpha(0.32)
        .setBlendMode(Phaser.BlendModes.ADD);

      const cap = this.add
        .image(0, 0, texKey)
        .setDisplaySize(def.radius * 2.15, def.radius * 2.15);

      if (def.type === 'b') {
        cap.setRotation(getBoostAngle(def));
      }

      const flash = this.add.circle(0, 0, def.radius + 1, 0xffffff, 0);

      const container = this.add.container(def.x, def.y, [halo, cap, flash]).setDepth(4);

      this.bumperVisuals.set(def.id, {
        def,
        container,
        halo,
        cap,
        flash,
        pulse: 0,
      });
    }
  }

  private getBumperAtPos(x: number, y: number): BumperDef | undefined {
    return this.bumpers.find((b) => Math.hypot(x - b.x, y - b.y) <= b.radius + 6);
  }

  private findFreeSpot(radius: number): { x: number; y: number } | null {
    // Try spiral / staggered candidates across the placement box
    for (let y = PLACE_BOX.y + radius + 8; y <= PLACE_BOX.y + PLACE_BOX.h - radius - 8; y += 22) {
      for (let x = PLACE_BOX.x + radius + 8; x <= PLACE_BOX.x + PLACE_BOX.w - radius - 8; x += 22) {
        if (isValidModulePlacement(x, y, radius, this.bumpers).valid) {
          return { x, y };
        }
      }
    }
    return null;
  }

  private currentModuleRadius(type: BumperType): number {
    return getScaledModuleRadius(type, this.stage);
  }

  private currentMaxModules(): number {
    return getMaxModulesForStage(this.stage);
  }

  private getTeleporterColor(pairId?: number): number {
    const palette = [0xc084fc, 0x38bdf8, 0xf472b6, 0xa3e635];
    if (!pairId) return palette[0];
    return palette[(pairId - 1) % palette.length];
  }

  private getPendingWarpAnchor(): BumperDef | undefined {
    if (this.pendingWarpPairId === null) return undefined;
    return this.bumpers.find(
      (b) => b.type === 't' && b.pairId === this.pendingWarpPairId
    );
  }

  private ensurePendingWarpCompleted(): void {
    if (this.pendingWarpPairId === null) return;
    const anchor = this.getPendingWarpAnchor();
    const pairId = this.pendingWarpPairId;
    this.pendingWarpPairId = null;
    if (!anchor) return;
    const spot = this.findFreeSpot(this.currentModuleRadius('t'));
    if (!spot) return;
    this.createAndStampBumper(spot.x, spot.y, 't', undefined, { pairId, linkTag: 'B' });
    this.teleportArcs.push({
      x1: anchor.x,
      y1: anchor.y,
      x2: spot.x,
      y2: spot.y,
      life: 0.45,
      maxLife: 0.45,
      color: this.getTeleporterColor(pairId),
    });
  }

  private createAndStampBumper(
    x: number,
    y: number,
    type: BumperType,
    angle?: number,
    extra?: { pairId?: number; linkTag?: 'A' | 'B' }
  ): BumperDef {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const def: BumperDef = {
      id: this.nextBumperId++,
      col: 0,
      row: 0,
      x: rx,
      y: ry,
      type,
      radius: this.currentModuleRadius(type),
      ...(type === 'b'
        ? { angle: angle ?? this.boostPreviewAngle ?? getBoostAimAngle(rx, ry) }
        : {}),
      ...(type === 't' && extra?.pairId !== undefined
        ? { pairId: extra.pairId, linkTag: extra.linkTag }
        : {}),
    };
    this.bumpers.push(def);
    this.physicsEngine.syncBumpers(this.bumpers);
    this.rebuildBumperVisuals();

    const vis = this.bumperVisuals.get(def.id);
    if (vis) vis.pulse = 1;

    const colHex =
      type === 's'
        ? 0x2de3e8
        : type === 'm'
          ? 0xff9d3a
          : type === 'c'
            ? 0xffe14d
            : type === 'b'
              ? 0x38f59a
              : 0xc084fc;
    this.spawnRing(def.x, def.y, colHex, 0.25, 1.55, 0.44);
    this.spawnBurst(def.x, def.y, colHex, 18, true);
    return def;
  }

  // ---- Mousewheel Boost Pad Rotation ----

  private handleWheel(e: WheelEvent): void {
    const interactive =
      this.mode === 'LOADOUT' ||
      this.mode === 'PLACE' ||
      (this.arranging && this.mode === 'READY');
    const canHoverRotateReady = this.mode === 'READY' && !this.arranging;
    if (!interactive && !canHoverRotateReady) return;

    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const gx = ((e.clientX - rect.left) / rect.width) * TABLE_W;
    const gy = ((e.clientY - rect.top) / rect.height) * TABLE_H;

    // Resolve rotation target: selected Boost Pad > hovered Boost Pad > active Boost Pad placement brush
    const selected =
      this.selectedBumperId !== null
        ? this.bumpers.find((b) => b.id === this.selectedBumperId)
        : undefined;
    const hovered = this.getBumperAtPos(gx, gy);
    const activeBrush = this.mode === 'PLACE' ? this.placingType : this.selectedShopType;

    const targetBoost =
      selected && selected.type === 'b'
        ? selected
        : hovered && hovered.type === 'b'
          ? hovered
          : null;
    const rotatingBrush = !targetBoost && interactive && activeBrush === 'b';

    if (!targetBoost && !rotatingBrush) return;

    e.preventDefault();
    this.audio.unlock();

    // Accumulate delta so trackpads feel smooth while discrete mouse wheels notch 15° per tick
    this.wheelAccum += e.deltaY;
    const threshold = Math.abs(e.deltaY) >= 40 ? 40 : 28;
    if (Math.abs(this.wheelAccum) < threshold) return;

    const dir = this.wheelAccum > 0 ? 1 : -1;
    this.wheelAccum = 0;
    const step = Math.PI / 12; // 15° increments

    if (targetBoost) {
      const current = getBoostAngle(targetBoost);
      const next = Math.round((current + dir * step) / step) * step;
      targetBoost.angle = next;
      this.physicsEngine.syncBumpers(this.bumpers);
      const vis = this.bumperVisuals.get(targetBoost.id);
      if (vis) {
        vis.cap.setRotation(next);
        vis.pulse = Math.max(vis.pulse, 0.35);
      }
      const now = this.time.now;
      if (now - this.lastWheelSound > 65) {
        this.audio.playGateLatch();
        this.lastWheelSound = now;
      }
      return;
    }

    const baseAngle =
      this.boostPreviewAngle !== null
        ? this.boostPreviewAngle
        : getBoostAimAngle(gx, gy);
    this.boostPreviewAngle = Math.round((baseAngle + dir * step) / step) * step;
    const now = this.time.now;
    if (now - this.lastWheelSound > 65) {
      this.audio.playGateLatch();
      this.lastWheelSound = now;
    }
  }

  // ---- Freeform Starter Loadout Interaction ----

  private handleLoadoutClick(x: number, y: number): void {
    const occupant = this.getBumperAtPos(x, y);

    // If a placed module is selected -> move it to any valid spaced spot!
    if (this.selectedBumperId !== null) {
      const selected = this.bumpers.find((b) => b.id === this.selectedBumperId);
      if (!selected) {
        this.selectedBumperId = null;
        this.emitSnapshot(true);
        return;
      }

      if (occupant && occupant.id === selected.id) {
        this.selectedBumperId = null;
        this.emitSnapshot(true);
        return;
      }

      const check = isValidModulePlacement(x, y, selected.radius, this.bumpers, selected.id);
      if (!check.valid) {
        this.audio.playWallHit(0.4);
        this.spawnFloatingText(
          x,
          y - 22,
          check.reason === 'spacing'
            ? 'TOO CLOSE'
            : check.reason === 'pod'
              ? 'POD ZONE'
              : 'OUT OF BOUNDS',
          '#ff7a82',
          14
        );
        return;
      }

      selected.x = Math.round(x);
      selected.y = Math.round(y);
      this.physicsEngine.syncBumpers(this.bumpers);
      this.rebuildBumperVisuals();
      this.spawnRing(selected.x, selected.y, 0xffe14d, 0.25, 1.28, 0.3);
      this.audio.playGateLatch();
      this.selectedBumperId = null;
      this.emitSnapshot(true);
      return;
    }

    // Clicking an existing module picks it up (move or refund!)
    if (occupant) {
      this.selectedBumperId = occupant.id;
      this.audio.playGateLatch();
      this.emitSnapshot(true);
      return;
    }

    // Clicking an open valid spot buys & places the selected module (Teleporter places Pad A, then free Pad B)
    const placingPendingPartner = this.pendingWarpPairId !== null;
    const activeType: BumperType | null = placingPendingPartner ? 't' : this.selectedShopType;
    if (!activeType) return;

    if (placingPendingPartner) {
      const r = this.currentModuleRadius('t');
      const check = isValidModulePlacement(x, y, r, this.bumpers);
      if (!check.valid) {
        this.audio.playWallHit(0.4);
        this.spawnFloatingText(
          x,
          y - 22,
          check.reason === 'spacing'
            ? 'NEED SPACE'
            : check.reason === 'pod'
              ? 'POD ZONE'
              : 'OUT OF BOUNDS',
          '#ff7a82',
          14
        );
        return;
      }
      const pairId = this.pendingWarpPairId!;
      const anchor = this.getPendingWarpAnchor();
      this.pendingWarpPairId = null;
      this.createAndStampBumper(x, y, 't', undefined, { pairId, linkTag: 'B' });
      this.audio.playWarpExit();
      this.spawnFloatingText(x, y - 26, 'LINKED!', '#d8b4fe', 17);
      if (anchor) {
        this.teleportArcs.push({
          x1: anchor.x,
          y1: anchor.y,
          x2: x,
          y2: y,
          life: 0.55,
          maxLife: 0.55,
          color: this.getTeleporterColor(pairId),
        });
      }
      if (this.bumpers.length >= STARTER_MAX_ITEMS) this.selectedShopType = null;
      this.emitSnapshot(true);
      return;
    }

    if (activeType === 't') {
      if (this.bumpers.length + 2 > STARTER_MAX_ITEMS) {
        this.spawnFloatingText(x, y - 22, 'NEED 2 SLOTS', '#ff7a82', 14);
        return;
      }
    } else if (this.bumpers.length >= STARTER_MAX_ITEMS) {
      return;
    }

    const cost = getModuleCost(activeType);
    if (this.coins < cost) return;

    const r = this.currentModuleRadius(activeType);
    const check = isValidModulePlacement(x, y, r, this.bumpers);
    if (!check.valid) {
      this.audio.playWallHit(0.4);
      this.spawnFloatingText(
        x,
        y - 22,
        check.reason === 'spacing'
          ? 'NEED SPACE'
          : check.reason === 'pod'
            ? 'POD ZONE'
            : 'OUT OF BOUNDS',
        '#ff7a82',
        14
      );
      return;
    }

    this.coins -= cost;
    if (activeType === 't') {
      const pairId = this.nextWarpPairId++;
      this.createAndStampBumper(x, y, 't', undefined, { pairId, linkTag: 'A' });
      this.pendingWarpPairId = pairId;
      this.audio.playCoinSpend();
      this.spawnFloatingText(x, y - 26, `PAD A · -${cost}c`, '#d8b4fe', 16);
    } else {
      this.createAndStampBumper(x, y, activeType);
      this.audio.playCoinSpend();
      this.spawnFloatingText(x, y - 26, `-${cost}c`, '#ffe14d', 18);
      if (this.bumpers.length >= STARTER_MAX_ITEMS) {
        this.selectedShopType = null;
      }
    }
    this.emitSnapshot(true);
  }

  public selectShopModule(type: BumperType): void {
    this.audio.unlock();
    if (this.mode !== 'LOADOUT' && this.mode !== 'READY') return;
    this.selectedBumperId = null;
    this.selectedShopType = this.selectedShopType === type ? null : type;
    if (this.mode === 'READY' && this.selectedShopType) {
      this.arranging = true;
    }
    this.emitSnapshot(true);
  }

  public refundSelectedBumper(): void {
    if (this.mode !== 'LOADOUT' || this.selectedBumperId === null) return;
    const idx = this.bumpers.findIndex((b) => b.id === this.selectedBumperId);
    if (idx === -1) return;
    const removed = this.bumpers[idx];
    const refund = getModuleCost(removed.type);

    if (removed.type === 't' && removed.pairId !== undefined) {
      const pairId = removed.pairId;
      this.bumpers = this.bumpers.filter((b) => !(b.type === 't' && b.pairId === pairId));
      if (this.pendingWarpPairId === pairId) this.pendingWarpPairId = null;
    } else {
      this.bumpers.splice(idx, 1);
    }

    this.coins += refund;
    this.selectedBumperId = null;
    if (!this.selectedShopType) this.selectedShopType = removed.type;

    this.physicsEngine.syncBumpers(this.bumpers);
    this.rebuildBumperVisuals();
    this.audio.playCoinRefund();
    this.spawnFloatingText(removed.x, removed.y - 16, `+${refund}c`, '#ffe14d', 19);
    this.spawnBurst(removed.x, removed.y, 0xffd27a, 10, false);
    this.emitSnapshot(true);
  }

  public autoFillStarter(): void {
    if (this.mode !== 'LOADOUT') return;
    this.audio.unlock();
    // Balanced Space Cadet starter layout clear of the mini-pinball pod & ramp (Warp Tube is a pricey save-up!)
    const plan: Array<{ x: number; y: number; type: BumperType }> = [
      { x: 168, y: 196, type: 's' },
      { x: 280, y: 196, type: 's' },
      { x: 92, y: 204, type: 'm' },
      { x: 224, y: 266, type: 'm' },
      { x: 338, y: 282, type: 'c' },
      { x: 168, y: 356, type: 'c' },
      { x: 284, y: 368, type: 's' },
      { x: 242, y: 452, type: 'b' },
    ];
    for (const item of plan) {
      if (this.bumpers.length >= STARTER_MAX_ITEMS) break;
      const cost = getModuleCost(item.type);
      if (this.coins < cost) continue;
      const r = this.currentModuleRadius(item.type);
      const target = isValidModulePlacement(item.x, item.y, r, this.bumpers).valid
        ? { x: item.x, y: item.y }
        : this.findFreeSpot(r);
      if (!target) continue;
      this.coins -= cost;
      this.createAndStampBumper(target.x, target.y, item.type);
    }
    this.audio.playCoinSpend();
    this.selectedBumperId = null;
    this.selectedShopType = null;
    this.emitSnapshot(true);
  }

  public finishLoadout(): void {
    if (this.mode !== 'LOADOUT') return;
    if (this.bumpers.length === 0) return;
    this.ensurePendingWarpCompleted();
    this.audio.unlock();
    this.audio.playUpgradePick();
    this.selectedShopType = null;
    this.selectedBumperId = null;
    this.hoveredPos = null;
    this.mode = 'READY';
    this.saveRun();
    this.emitSnapshot(true);
  }

  private commitUpgradeRecord(id: UpgradeId): void {
    const existing = this.acquiredMap.get(id);
    if (existing) {
      existing.count += 1;
    } else {
      const def = UPGRADE_CATALOG.find((u) => u.id === id)!;
      this.acquiredMap.set(id, { def, count: 1 });
    }
  }

  private placeUpgradeBumperAt(x: number, y: number): void {
    if (this.mode !== 'PLACE' || !this.placingType || !this.pendingUpgradeId) return;
    const type = this.placingType;
    const r = this.currentModuleRadius(type);
    const check = isValidModulePlacement(x, y, r, this.bumpers);
    if (!check.valid) {
      this.audio.playWallHit(0.4);
      this.spawnFloatingText(
        x,
        y - 22,
        check.reason === 'spacing'
          ? 'NEED SPACE'
          : check.reason === 'pod'
            ? 'POD ZONE'
            : 'OUT OF BOUNDS',
        '#ff7a82',
        14
      );
      return;
    }

    const upId = this.pendingUpgradeId;
    if (type === 't' && this.pendingWarpPairId === null) {
      const pairId = this.nextWarpPairId++;
      this.createAndStampBumper(x, y, 't', undefined, { pairId, linkTag: 'A' });
      this.pendingWarpPairId = pairId;
      this.audio.playUpgradePick();
      this.spawnFloatingText(x, y - 24, 'PAD A · PLACE B!', '#d8b4fe', 16);
      this.emitSnapshot(true);
      return;
    }

    if (type === 't' && this.pendingWarpPairId !== null) {
      const pairId = this.pendingWarpPairId;
      const anchor = this.getPendingWarpAnchor();
      this.pendingWarpPairId = null;
      this.createAndStampBumper(x, y, 't', undefined, { pairId, linkTag: 'B' });
      this.audio.playWarpExit();
      this.spawnFloatingText(x, y - 24, 'LINKED!', '#d8b4fe', 17);
      if (anchor) {
        this.teleportArcs.push({
          x1: anchor.x,
          y1: anchor.y,
          x2: x,
          y2: y,
          life: 0.55,
          maxLife: 0.55,
          color: this.getTeleporterColor(pairId),
        });
      }
    } else {
      this.createAndStampBumper(x, y, type);
      this.audio.playUpgradePick();

      const textCol =
        type === 's'
          ? '#2de3e8'
          : type === 'm'
            ? '#ffb347'
            : type === 'c'
              ? '#ffe14d'
              : '#38f59a';
      this.spawnFloatingText(x, y - 24, `${getModuleLabel(type).toUpperCase()} ON`, textCol, 16);
    }

    this.commitUpgradeRecord(upId);
    this.placingType = null;
    this.pendingUpgradeId = null;
    this.hoveredPos = null;
    this.currentOffers = [];
    this.stage += 1;
    this.setupStage();
    this.emitSnapshot(true);
  }

  private handleArrangeClick(x: number, y: number): void {
    const occupant = this.getBumperAtPos(x, y);

    if (this.pendingWarpPairId !== null && !occupant && this.selectedBumperId === null) {
      const r = this.currentModuleRadius('t');
      const check = isValidModulePlacement(x, y, r, this.bumpers);
      if (!check.valid) {
        this.audio.playWallHit(0.4);
        this.spawnFloatingText(
          x,
          y - 22,
          check.reason === 'spacing'
            ? 'NEED SPACE'
            : check.reason === 'pod'
              ? 'POD ZONE'
              : 'OUT OF BOUNDS',
          '#ff7a82',
          14
        );
        return;
      }
      const pairId = this.pendingWarpPairId;
      const anchor = this.getPendingWarpAnchor();
      this.pendingWarpPairId = null;
      this.createAndStampBumper(x, y, 't', undefined, { pairId, linkTag: 'B' });
      this.audio.playWarpExit();
      this.spawnFloatingText(x, y - 24, 'LINKED!', '#d8b4fe', 17);
      if (anchor) {
        this.teleportArcs.push({
          x1: anchor.x,
          y1: anchor.y,
          x2: x,
          y2: y,
          life: 0.55,
          maxLife: 0.55,
          color: this.getTeleporterColor(pairId),
        });
      }
      this.emitSnapshot(true);
      return;
    }

    if (this.selectedShopType && !occupant && this.selectedBumperId === null) {
      const cost = getModuleCost(this.selectedShopType);
      const needsSlots = this.selectedShopType === 't' ? 2 : 1;
      if (this.coins >= cost && this.bumpers.length + needsSlots <= this.currentMaxModules()) {
        const r = this.currentModuleRadius(this.selectedShopType);
        const check = isValidModulePlacement(x, y, r, this.bumpers);
        if (!check.valid) {
          this.audio.playWallHit(0.4);
          this.spawnFloatingText(
            x,
            y - 22,
            check.reason === 'spacing'
              ? 'NEED SPACE'
              : check.reason === 'pod'
                ? 'POD ZONE'
                : 'OUT OF BOUNDS',
            '#ff7a82',
            14
          );
          return;
        }
        this.coins -= cost;
        if (this.selectedShopType === 't') {
          const pairId = this.nextWarpPairId++;
          this.createAndStampBumper(x, y, 't', undefined, { pairId, linkTag: 'A' });
          this.pendingWarpPairId = pairId;
          this.audio.playCoinSpend();
          this.spawnFloatingText(x, y - 24, `PAD A · -${cost}c`, '#d8b4fe', 16);
        } else {
          this.createAndStampBumper(x, y, this.selectedShopType);
          this.audio.playCoinSpend();
          this.spawnFloatingText(x, y - 24, `-${cost}c`, '#ffe14d', 17);
        }
        this.emitSnapshot(true);
        return;
      }
    }

    if (this.selectedBumperId === null) {
      if (occupant) {
        this.selectedBumperId = occupant.id;
        this.selectedShopType = null;
        this.audio.playGateLatch();
        this.emitSnapshot(true);
      }
      return;
    }

    const selected = this.bumpers.find((b) => b.id === this.selectedBumperId);
    if (!selected) {
      this.selectedBumperId = null;
      this.emitSnapshot(true);
      return;
    }

    if (occupant && occupant.id === selected.id) {
      this.selectedBumperId = null;
      this.emitSnapshot(true);
      return;
    }

    const check = isValidModulePlacement(x, y, selected.radius, this.bumpers, selected.id);
    if (!check.valid) {
      this.audio.playWallHit(0.4);
      this.spawnFloatingText(
        x,
        y - 22,
        check.reason === 'spacing'
          ? 'TOO CLOSE'
          : check.reason === 'pod'
            ? 'POD ZONE'
            : 'OUT OF BOUNDS',
        '#ff7a82',
        14
      );
      return;
    }

    selected.x = Math.round(x);
    selected.y = Math.round(y);
    this.physicsEngine.syncBumpers(this.bumpers);
    this.rebuildBumperVisuals();

    const vis = this.bumperVisuals.get(selected.id);
    if (vis) vis.pulse = 0.85;
    this.spawnRing(selected.x, selected.y, 0x2de3e8, 0.25, 1.25, 0.3);
    this.audio.playUpgradePick();
    this.selectedBumperId = null;
    this.emitSnapshot(true);
  }

  // ---- Public Controller Methods ----

  public startRun(): void {
    this.commitRecords();
    this.clearRun();
    this.audio.unlock();
    this.stage = 1;
    this.score = 0;
    this.coins = STARTING_COINS;
    this.stageCoinReward = 0;
    this.base = 0;
    this.mult = 1;
    this.combo = 1;
    this.lastComboTier = 1;
    this.idleTime = 0;
    this.critChance = 0.1;
    this.maxBalls = 3;
    this.gravityMult = 1;
    this.flipperLength = FLIPPER_BASE_LENGTH;
    this.peakCombo = 1;
    this.totalCrits = 0;
    this.totalHits = 0;
    this.stageDamage = 0;
    this.isNewBestStage = false;
    this.isNewBestScore = false;
    this.selectedShopType = 's';
    this.placingType = null;
    this.pendingUpgradeId = null;
    this.arranging = false;
    this.selectedBumperId = null;
    this.hoveredPos = null;
    this.boostPreviewAngle = null;
    this.nextWarpPairId = 1;
    this.pendingWarpPairId = null;
    this.lastScaleTier = 0;
    this.teleportArcs.length = 0;
    this.sliderProgress = 0;
    this.acquiredMap.clear();
    this.currentOffers = [];

    // Start run completely EMPTY inside the freeform placement bay
    this.bumpers = [];
    this.nextBumperId = 1;

    this.physicsEngine.setFlipperLength(this.flipperLength);
    this.physicsEngine.syncBumpers(this.bumpers);
    this.rebuildBumperVisuals();
    this.clearFloatingEffects();

    this.hpMax = getStageHp(this.stage);
    this.hp = this.hpMax;
    this.balls = this.maxBalls;
    this.miniPodState.phase = 'off';
    this.physicsEngine.setBallSuspended(false);
    this.ballSprite.setVisible(true);
    this.ballShadow.setVisible(true);
    this.updateGravity();
    this.tunnelT = null;
    this.ballSprite.setVisible(true);
    this.ballShadow.setVisible(true);
    this.physicsEngine.spawnBall();
    this.mode = 'LOADOUT';
    this.emitSnapshot(true);
  }

  public goToTitle(): void {
    this.commitRecords();
    this.mode = 'TITLE';
    this.plungerHeld = false;
    this.plungerCharge = 0;
    this.touchFlippers.clear();
    this.extLeftPressed = false;
    this.extRightPressed = false;
    this.arranging = false;
    this.selectedBumperId = null;
    this.placingType = null;
    this.pendingUpgradeId = null;
    this.clearFloatingEffects();
    this.resetWorldObjectsForTitle();
    this.emitSnapshot(true);
  }

  public togglePause(): void {
    if (this.mode === 'READY' || this.mode === 'PLAYING') {
      this.previousMode = this.mode;
      this.mode = 'PAUSED';
      this.keysDown.clear();
      this.touchFlippers.clear();
      this.extLeftPressed = false;
      this.extRightPressed = false;
      this.plungerHeld = false;
      this.emitSnapshot(true);
    } else if (this.mode === 'PAUSED') {
      this.mode = this.previousMode;
      this.emitSnapshot(true);
    }
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitSnapshot(true);
  }

  public toggleArrange(): void {
    if (this.mode !== 'READY') return;
    if (this.arranging) this.ensurePendingWarpCompleted();
    this.arranging = !this.arranging;
    this.selectedBumperId = null;
    this.selectedShopType = null;
    this.hoveredPos = null;
    this.emitSnapshot(true);
  }

  public autoPlaceBumper(): void {
    if (this.mode !== 'PLACE' || !this.placingType) return;
    const spot = this.findFreeSpot(this.currentModuleRadius(this.placingType));
    if (spot) {
      this.placeUpgradeBumperAt(spot.x, spot.y);
      // If a Teleporter Pad A was just auto-placed, auto-place Pad B too so it finishes cleanly
      if (this.mode === 'PLACE' && this.pendingWarpPairId !== null) {
        const spotB = this.findFreeSpot(this.currentModuleRadius('t'));
        if (spotB) this.placeUpgradeBumperAt(spotB.x, spotB.y);
      }
    }
  }

  public selectUpgrade(index: number): void {
    if (this.mode !== 'SHOP') return;
    const offer = this.currentOffers[index];
    if (!offer) return;

    this.audio.unlock();
    this.audio.playUpgradePick();

    if (
      offer.id === 'score_bumper' ||
      offer.id === 'mult_bumper' ||
      offer.id === 'crit_bumper' ||
      offer.id === 'boost_pad' ||
      offer.id === 'warp_tube'
    ) {
      this.placingType =
        offer.id === 'score_bumper'
          ? 's'
          : offer.id === 'mult_bumper'
            ? 'm'
            : offer.id === 'crit_bumper'
              ? 'c'
              : offer.id === 'boost_pad'
                ? 'b'
                : 't';
      this.pendingUpgradeId = offer.id;
      this.mode = 'PLACE';
      this.hoveredPos = null;
      this.emitSnapshot(true);
      return;
    }

    this.applyStatUpgrade(offer.id);
    this.commitUpgradeRecord(offer.id);

    this.stage += 1;
    this.currentOffers = [];
    this.setupStage();
    this.emitSnapshot(true);
  }

  public setExternalFlipper(side: 0 | 1, pressed: boolean): void {
    this.audio.unlock();
    if (side === 0) this.extLeftPressed = pressed;
    else this.extRightPressed = pressed;
  }

  public setPlungerHeld(held: boolean): void {
    this.audio.unlock();
    if (this.mode !== 'READY' && this.mode !== 'PLAYING') return;
    if (held) {
      this.plungerHeld = true;
    } else if (this.plungerHeld) {
      const power = 0.4 + 0.6 * this.plungerCharge;
      this.plungerHeld = false;
      this.triggerLaunch(power);
    }
  }

  public triggerLaunch(power = 0.92): void {
    this.audio.unlock();
    if (this.mode !== 'READY' && this.mode !== 'PLAYING') return;
    if (!this.physicsEngine.isBallInShooter()) return;
    const launched = this.physicsEngine.launchBall(power);
    if (launched) {
      this.mode = 'PLAYING';
      this.arranging = false;
      this.selectedBumperId = null;
      this.selectedShopType = null;
      this.hoveredPos = null;
      this.plungerCharge = 0;
      this.plungerReleaseBounce = 1;
      this.stillTimer = 0;
      this.ballSaveAvailable = true;
      this.ballSaveTimer = 0;
      this.audio.playLaunch(power);
      this.spawnBurst(453.5, 745, 0xffd27a, 14, true);
      this.cameras.main.shake(95, 0.004);
      this.emitSnapshot(true);
    }
  }

  private canNudge(): boolean {
    return !!this.physicsEngine && canManualNudge(
      this.mode === 'PLAYING',
      this.nudgeCooldown,
      this.physicsEngine.getBallState(),
      this.tunnelT !== null || this.miniPodState.phase !== 'off',
    );
  }

  public triggerNudge(direction: NudgeDirection = 'up'): void {
    if (!this.canNudge()) return;
    const b = this.physicsEngine.getBallState();

    this.audio.unlock();
    this.nudgeCooldown = NUDGE_COOLDOWN_SECONDS;
    this.stillTimer = 0;
    const { vx, vy } = MANUAL_NUDGE[direction];
    this.physicsEngine.applyNudge(vx, vy);
    this.audio.playNudge();
    this.cameras.main.shake(120, 0.007);
    this.spawnFloatingText(b.x, b.y - 26, `NUDGE ${direction === 'left' ? '←' : direction === 'right' ? '→' : '↑'}`, '#8b96c4', 18);
    this.emitSnapshot(true);
  }

  // ---- Stage & Upgrade Internals ----

  private setupStage(): void {
    this.hpMax = getStageHp(this.stage);
    this.hp = this.hpMax;
    this.balls = this.maxBalls;
    this.combo = 1;
    this.lastComboTier = 1;
    this.stageDamage = 0;
    this.idleTime = 0;
    this.nudgeCooldown = 0;
    this.arranging = false;
    this.selectedBumperId = null;
    this.selectedShopType = null;
    this.miniPodState.phase = 'off';
    this.ballSprite.setVisible(true);
    this.ballShadow.setVisible(true);
    this.physicsEngine.setBallSuspended(false);

    // After every boss stage (5, 10, 15...), shrink all modules by 20% and unlock +6 slots
    const tier = getBossesCleared(this.stage);
    if (tier > this.lastScaleTier) {
      this.lastScaleTier = tier;
      for (const b of this.bumpers) {
        b.radius = this.currentModuleRadius(b.type);
      }
      this.physicsEngine.syncBumpers(this.bumpers);
      this.rebuildBumperVisuals();
      this.spawnFloatingText(TABLE_W / 2 - 16, 200, 'MODULES -20%! +6 SLOTS', '#ffe14d', 18);
      this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.16);
    }

    this.updateGravity();
    this.spawnBall();
    this.saveRun();
  }

  private updateGravity(): void {
    const g = 1300 * (1 + 0.03 * (this.stage - 1)) * this.gravityMult;
    this.physicsEngine.setGravityPx(g);
  }

  /** Swallows a ball shot at the mouth and spits it out at the top, faster. */
  private stepTunnel(dt: number): void {
    if (this.tunnelT === null) {
      if (this.miniPodState.phase !== 'off' || !entersTunnel(this.physicsEngine.getBallState())) return;
      this.tunnelT = 0;
      this.physicsEngine.setBallSuspended(true);
      this.ballSprite.setVisible(false);
      this.ballShadow.setVisible(false);
      this.audio.playBumper('t', this.combo, false);
      return;
    }
    this.tunnelT += dt / TUNNEL.seconds;
    if (this.tunnelT < 1) return;
    this.tunnelT = null;
    this.trailHistory.length = 0;
    this.ballSprite.setVisible(true);
    this.ballShadow.setVisible(true);
    const { x, y } = tunnelPoint(1);
    this.physicsEngine.teleportAndLaunch(x, y, -520, -60);
    this.audio.playWarpExit();
    this.spawnBurst(x, y, 0xffc44d, 18, true);

    this.combo = Math.min(5, Math.round((this.combo + 0.15) * 100) / 100);
    this.peakCombo = Math.max(this.peakCombo, this.combo);
    const dmg = Math.round((40 + this.base * 0.6) * this.mult * this.combo);
    this.score += dmg;
    this.hp = Math.max(0, this.hp - dmg);
    this.spawnFloatingText(x, y + 26, `ROCKET TUNNEL +${dmg}`, '#ffc44d', 16);
    if (this.hp <= 0) this.triggerStageClear();
  }

  private spawnBall(): void {
    this.tunnelT = null;
    this.ballSprite?.setVisible(true);
    this.ballShadow?.setVisible(true);
    this.physicsEngine.spawnBall();
    this.trailHistory.length = 0;
    this.mode = 'READY';
    this.stillTimer = 0;
    this.plungerCharge = 0;
    this.plungerHeld = false;
    this.ballSaveAvailable = true;
    this.ballSaveTimer = 0;
    this.nudgeCooldown = 0;
  }

  private applyStatUpgrade(id: UpgradeId): void {
    switch (id) {
      case 'base':
        this.base += 12;
        break;
      case 'mult':
        this.mult = Math.round((this.mult + 0.3) * 10) / 10;
        break;
      case 'crit':
        this.critChance = Math.min(0.8, Math.round((this.critChance + 0.15) * 100) / 100);
        break;
      case 'ball':
        this.maxBalls += 1;
        break;
      case 'flipper':
        this.flipperLength = Math.min(FLIPPER_MAX_LENGTH, this.flipperLength * 1.12);
        this.physicsEngine.setFlipperLength(this.flipperLength);
        break;
      case 'gravity':
        this.gravityMult *= 0.9;
        this.updateGravity();
        break;
    }
  }

  private buildUpgradeOffers(): UpgradeOffer[] {
    const freeSlots = this.currentMaxModules() - this.bumpers.length;
    const eligible = UPGRADE_CATALOG.filter((u) => {
      if (u.requiresSlot && freeSlots <= 0) return false;
      if (u.id === 'flipper' && this.flipperLength >= FLIPPER_MAX_LENGTH - 0.5) return false;
      if (u.id === 'crit' && this.critChance >= 0.8) return false;
      return true;
    });

    const shuffled = [...eligible].sort(() => Math.random() - 0.5).slice(0, 3);
    return shuffled.map((u) => ({
      ...u,
      deltaText: this.computeUpgradeDelta(u.id),
    }));
  }

  private computeUpgradeDelta(id: UpgradeId): string {
    switch (id) {
      case 'base':
        return `+${this.base} → +${this.base + 12}`;
      case 'mult':
        return `×${this.mult.toFixed(1)} → ×${(this.mult + 0.3).toFixed(1)}`;
      case 'crit':
        return `${Math.round(this.critChance * 100)}% → ${Math.round(Math.min(0.8, this.critChance + 0.15) * 100)}%`;
      case 'ball':
        return `${this.maxBalls} → ${this.maxBalls + 1} balls`;
      case 'flipper': {
        const next = Math.min(FLIPPER_MAX_LENGTH, this.flipperLength * 1.12);
        return `${Math.round(this.flipperLength)} → ${Math.round(next)} px`;
      }
      case 'gravity':
        return `${Math.round(this.gravityMult * 100)}% → ${Math.round(this.gravityMult * 90)}%`;
      default:
        return `Place freely on deck (${this.currentMaxModules() - this.bumpers.length} free)`;
    }
  }

  private handleBumperHit(bumperId: number, nx: number, ny: number): void {
    const fixed = FIXED_BUMPERS.find((b) => b.id === bumperId);
    const vis = this.bumperVisuals.get(bumperId);
    const def = fixed ?? vis?.def;
    if (!def) return;

    if (vis) vis.pulse = 1;
    else this.fixedPulse.set(bumperId, 1);
    this.idleTime = 0;
    this.combo = Math.min(5, Math.round((this.combo + 0.1) * 10) / 10);
    if (this.combo > this.peakCombo) this.peakCombo = this.combo;

    const comboTier = Math.floor(this.combo);
    if (comboTier > this.lastComboTier && comboTier >= 2) {
      this.lastComboTier = comboTier;
      this.showComboCallout(`COMBO ×${comboTier}`);
    }

    // Crit Bumper guarantees a critical strike!
    const isCrit = def.type === 'c' || Math.random() < this.critChance;
    if (isCrit) this.totalCrits += 1;
    this.totalHits += 1;

    const hitBase = (def.type === 's' ? 35 : def.type === 'c' ? 28 : 18) + this.base;
    const dmg = Math.round(hitBase * this.mult * this.combo * (isCrit ? 2 : 1) * (fixed ? FIXED_BUMPER_BONUS : 1));

    if (def.type === 'm') {
      this.mult = Math.round((this.mult + 0.1) * 10) / 10;
      this.spawnFloatingText(def.x, def.y - 48, '+0.1 MULT', '#ffb347', 16);
    }

    this.score += dmg;
    this.hp = Math.max(0, this.hp - dmg);
    this.stageDamage += dmg;
    this.lastDamage = dmg;
    this.lastWasCrit = isCrit;
    this.hitFlashSeq += 1;

    const color = isCrit ? 0xffe14d : def.type === 's' ? 0x2de3e8 : 0xff8a36;
    this.audio.playBumper(def.type, this.combo, isCrit);

    this.spawnRing(def.x, def.y, color, 0.35, isCrit ? 1.8 : 1.28, isCrit ? 0.42 : 0.32);
    if (isCrit) this.spawnRing(def.x, def.y, 0xffffff, 0.25, 1.35, 0.25);
    this.spawnBurst(
      def.x + nx * def.radius,
      def.y + ny * def.radius,
      color,
      isCrit ? 22 : 12,
      isCrit
    );

    this.spawnFloatingText(
      def.x,
      def.y - 26,
      isCrit ? `CRIT! +${dmg}` : `+${dmg}`,
      isCrit ? '#ffe14d' : '#ffffff',
      isCrit ? 24 : 18
    );

    if (isCrit) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.036);
      this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.16);
      this.cameras.main.shake(125, 0.0085);
    } else {
      this.cameras.main.shake(70, 0.0038);
    }

    if (
      this.hp <= 0 &&
      this.mode !== 'STAGE_CLEAR' &&
      this.mode !== 'SHOP' &&
      this.mode !== 'PLACE'
    ) {
      this.triggerStageClear();
    } else {
      this.emitSnapshot(true);
    }
  }

  private triggerStageClear(): void {
    this.mode = 'STAGE_CLEAR';
    this.miniPodState.phase = 'off';
    this.ballSprite.setVisible(true);
    this.ballShadow.setVisible(true);
    this.physicsEngine.setBallSuspended(false);
    this.stageClearTimer = 1.05;
    this.hitstopTimer = 0.085;
    this.screenFlashAlpha = 0.4;
    this.stageCoinReward = getStageCoinReward(this.stage);
    this.coins += this.stageCoinReward;
    this.audio.playStageClear();
    this.cameras.main.shake(260, 0.012);

    const b = this.physicsEngine.getBallState();
    this.spawnBurst(b.x, b.y, 0xffe14d, 36, true);
    this.spawnRing(b.x, b.y, 0xffe14d, 0.25, 2.2, 0.55);

    for (let i = 0; i < 3; i++) {
      this.time.delayedCall(i * 180, () => {
        const fx = 110 + Math.random() * 230;
        const fy = 150 + Math.random() * 240;
        const col = [0x2de3e8, 0xffb347, 0xffe14d][i % 3];
        this.spawnBurst(fx, fy, col, 26, true);
        this.spawnRing(fx, fy, col, 0.2, 1.7, 0.48);
      });
    }

    this.showComboCallout(`+${this.stageCoinReward} COINS!`);
    this.emitSnapshot(true);
  }

  private openShop(): void {
    this.mode = 'SHOP';
    this.currentOffers = this.buildUpgradeOffers();
    this.saveRun();
    this.emitSnapshot(true);
  }

  private handleBallDrain(): void {
    if (this.ballSaveAvailable && this.ballSaveTimer > 0 && this.ballSaveTimer < 3.8 && this.hp > 0) {
      this.ballSaveAvailable = false;
      this.audio.playBallSave();
      this.spawnBurst(223.5, 760, 0x2de3e8, 22, true);
      this.spawnRing(223.5, 760, 0x2de3e8, 0.25, 1.7, 0.45);
      this.spawnFloatingText(223.5, 665, 'BALL SAVED!', '#2de3e8', 24);
      this.physicsEngine.spawnBall();
      this.trailHistory.length = 0;
      this.mode = 'READY';
      this.emitSnapshot(true);
      return;
    }

    this.audio.playDrain();
    this.cameras.main.shake(150, 0.006);
    this.spawnBurst(223.5, 800, 0xe5383b, 18, false);
    this.balls -= 1;
    this.combo = 1;
    this.lastComboTier = 1;

    if (this.balls <= 0 && this.hp > 0) {
      this.triggerGameOver();
    } else {
      this.spawnBall();
      this.emitSnapshot(true);
    }
  }

  /** Safe to call repeatedly: also covers runs abandoned before game over. */
  private commitRecords(): void {
    const next = mergeRecords({ bestStage: this.bestStage, bestScore: this.bestScore }, this.stage, this.score);
    this.isNewBestStage = next.isNewBestStage;
    this.isNewBestScore = next.isNewBestScore;
    this.bestStage = next.bestStage;
    this.bestScore = next.bestScore;
    if (next.isNewBestStage || next.isNewBestScore) this.saveRecords();
  }

  private saveRun(): void {
    writeRun({
      stage: this.stage, score: this.score, coins: this.coins, base: this.base, mult: this.mult,
      critChance: this.critChance, maxBalls: this.maxBalls, gravityMult: this.gravityMult,
      flipperLength: this.flipperLength, peakCombo: this.peakCombo, totalCrits: this.totalCrits,
      totalHits: this.totalHits, lastScaleTier: this.lastScaleTier,
      nextBumperId: this.nextBumperId, nextWarpPairId: this.nextWarpPairId,
      bumpers: this.bumpers,
      upgrades: [...this.acquiredMap].map(([id, u]) => [id, u.count]),
      offers: this.mode === 'SHOP' ? this.currentOffers : [],
    });
    this.savedStage = this.stage;
  }

  private clearRun(): void {
    writeRun(null);
    this.savedStage = null;
  }

  public resumeRun(): void {
    const save = readRun();
    if (!save) return;
    this.startRun();
    const { upgrades, offers, bumpers, ...stats } = save;
    Object.assign(this, stats);
    this.bumpers = bumpers;
    for (const [id, count] of upgrades) {
      const def = UPGRADE_CATALOG.find((u) => u.id === id);
      if (def) this.acquiredMap.set(id, { def, count });
    }
    this.selectedShopType = null;
    this.physicsEngine.setFlipperLength(this.flipperLength);
    this.physicsEngine.syncBumpers(this.bumpers);
    this.rebuildBumperVisuals();
    this.setupStage();
    if (offers.length) {
      // Restore the same draft so reloading cannot reroll it.
      this.hp = 0;
      this.currentOffers = offers;
      this.mode = 'SHOP';
      this.saveRun();
    }
    this.emitSnapshot(true);
  }

  private triggerGameOver(): void {
    this.clearRun();
    this.mode = 'GAME_OVER';
    this.commitRecords();
    this.audio.playGameOver();
    this.emitSnapshot(true);
  }

  // ---- Input Handlers ----

  private handleKeyDown(e: KeyboardEvent): void {
    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    this.audio.unlock();
    if (e.repeat) return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.arranging) {
        this.toggleArrange();
        return;
      }
      if (this.mode === 'READY' || this.mode === 'PLAYING' || this.mode === 'PAUSED') {
        this.togglePause();
        return;
      }
    }

    if (this.mode === 'TITLE') {
      if (e.code === 'Enter' || e.code === 'Space') {
        if (this.savedStage) this.resumeRun();
        else this.startRun();
      }
      return;
    }

    if (this.mode === 'LOADOUT') {
      if (e.code === 'Digit1') this.selectShopModule('s');
      else if (e.code === 'Digit2') this.selectShopModule('c');
      else if (e.code === 'Digit3') this.selectShopModule('m');
      else if (e.code === 'Digit4') this.selectShopModule('b');
      else if (e.code === 'Digit5') this.selectShopModule('t');
      else if (e.code === 'Backspace' || e.code === 'Delete') this.refundSelectedBumper();
      else if (e.code === 'Enter' && this.bumpers.length > 0) this.finishLoadout();
      return;
    }

    if (this.mode === 'SHOP') {
      if (e.code === 'Digit1') this.selectUpgrade(0);
      else if (e.code === 'Digit2') this.selectUpgrade(1);
      else if (e.code === 'Digit3') this.selectUpgrade(2);
      return;
    }

    if (this.mode === 'PLACE') {
      if (e.code === 'Enter' || e.code === 'Space') this.autoPlaceBumper();
      return;
    }

    if (this.mode === 'GAME_OVER') {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyR') this.startRun();
      return;
    }

    if (this.mode === 'PAUSED') {
      if (e.code === 'Enter') this.togglePause();
      return;
    }

    this.keysDown.add(e.code);

    if (e.code === 'Space' || e.code === 'ArrowDown') {
      if (this.physicsEngine.isBallInShooter()) this.plungerHeld = true;
    }

    const nudgeDirection = getNudgeDirection(e.code);
    if (nudgeDirection) this.triggerNudge(nudgeDirection);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keysDown.delete(e.code);
    if (
      (e.code === 'Space' || e.code === 'ArrowDown') &&
      this.plungerHeld &&
      this.physicsEngine.isBallInShooter()
    ) {
      const power = 0.4 + 0.6 * this.plungerCharge;
      this.plungerHeld = false;
      this.triggerLaunch(power);
    }
  }

  private handleWindowBlur(): void {
    this.keysDown.clear();
    this.touchFlippers.clear();
    this.extLeftPressed = false;
    this.extRightPressed = false;
    this.plungerHeld = false;
    // Never let a live ball drain while the player is looking elsewhere.
    if (!this.arranging && (this.mode === 'READY' || this.mode === 'PLAYING')) this.togglePause();
  }

  private isLeftPressed(): boolean {
    if (this.extLeftPressed) return true;
    for (const s of this.touchFlippers.values()) {
      if (s === 0) return true;
    }
    return FLIPPER_KEYS[0].some((code) => this.keysDown.has(code));
  }

  private isRightPressed(): boolean {
    if (this.extRightPressed) return true;
    for (const s of this.touchFlippers.values()) {
      if (s === 1) return true;
    }
    return FLIPPER_KEYS[1].some((code) => this.keysDown.has(code));
  }

  // ---- VFX Helpers ----

  private spawnBurst(x: number, y: number, color: number, count: number, includeSparks: boolean): void {
    this.dotEmitter.setParticleTint(color);
    this.dotEmitter.emitParticleAt(x, y, Math.ceil(count * 0.65));
    if (includeSparks) {
      this.sparkEmitter.setParticleTint(color);
      this.sparkEmitter.emitParticleAt(x, y, Math.ceil(count * 0.55));
    }
  }

  private spawnRing(
    x: number,
    y: number,
    color: number,
    startScale: number,
    endScale: number,
    duration: number
  ): void {
    const sprite = this.add
      .image(x, y, 'particle-ring')
      .setTint(color)
      .setScale(startScale)
      .setAlpha(0.95)
      .setDepth(6)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.shockRings.push({
      sprite,
      life: duration,
      maxLife: duration,
      startScale,
      endScale,
    });
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string, size: number): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: '"Barlow Condensed", sans-serif',
        fontSize: `${size}px`,
        fontStyle: '800',
        color,
        stroke: '#090d1f',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(14)
      .setScale(0.65);

    this.tweens.add({
      targets: text,
      scale: 1.08,
      duration: 90,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (text.active) {
          this.tweens.add({
            targets: text,
            scale: 1,
            duration: 90,
            ease: 'Quad.easeOut',
          });
        }
      },
    });

    this.floatingTexts.push({
      text,
      vy: -56,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  private showComboCallout(msg: string): void {
    this.comboCalloutText.setText(msg);
    this.comboCalloutText.setAlpha(1);
    this.comboCalloutText.setScale(0.65);
    this.tweens.killTweensOf(this.comboCalloutText);
    this.tweens.add({
      targets: this.comboCalloutText,
      scale: 1.05,
      duration: 130,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.comboCalloutText,
          alpha: 0,
          scale: 0.95,
          delay: 420,
          duration: 320,
          ease: 'Quad.easeIn',
        });
      },
    });
  }

  private clearFloatingEffects(): void {
    for (const f of this.floatingTexts) f.text.destroy();
    this.floatingTexts.length = 0;
    for (const r of this.shockRings) r.sprite.destroy();
    this.shockRings.length = 0;
    this.trailHistory.length = 0;
    this.screenFlashAlpha = 0;
    this.hitstopTimer = 0;
    this.tweens.killTweensOf(this.comboCalloutText);
    this.comboCalloutText.setAlpha(0);
  }

  // ---- Main Frame Loop ----

  public update(_time: number, rawDeltaMs: number): void {
    const rawDt = Math.min(rawDeltaMs / 1000, 0.05);
    this.ambientTime += rawDt;

    const targetSlider = this.physicsEngine.isGateClosed() ? 1 : 0;
    const sliderSpeed = targetSlider === 1 ? 8.5 : 5.5;
    this.sliderProgress +=
      Math.sign(targetSlider - this.sliderProgress) *
      Math.min(Math.abs(targetSlider - this.sliderProgress), rawDt * sliderSpeed);

    if (this.screenFlashAlpha > 0) {
      this.screenFlashAlpha = Math.max(0, this.screenFlashAlpha - rawDt * 1.9);
      this.screenFlashRect.setAlpha(this.screenFlashAlpha);
    }

    this.plungerReleaseBounce = Math.max(0, this.plungerReleaseBounce - rawDt * 2.4);
    this.gateFlash = Math.max(0, this.gateFlash - rawDt * 3.5);
    this.flipperFlash[0] = Math.max(0, this.flipperFlash[0] - rawDt * 5);
    this.flipperFlash[1] = Math.max(0, this.flipperFlash[1] - rawDt * 5);
    this.slingshotFlash[0] = Math.max(0, this.slingshotFlash[0] - rawDt * 4.5);
    this.slingshotFlash[1] = Math.max(0, this.slingshotFlash[1] - rawDt * 4.5);
    if (this.nudgeCooldown > 0) this.nudgeCooldown = Math.max(0, this.nudgeCooldown - rawDt);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      this.renderWorld();
      return;
    }

    if (this.mode === 'STAGE_CLEAR') {
      this.stageClearTimer -= rawDt;
      this.updateEffects(rawDt);
      this.renderWorld();
      if (this.stageClearTimer <= 0) this.openShop();
      return;
    }

    if (this.mode === 'READY' || this.mode === 'PLAYING') {
      const leftDown = this.isLeftPressed();
      const rightDown = this.isRightPressed();

      const now = this.ambientTime;
      if (leftDown !== this.prevLeftDown && now - this.lastLeftFlipSound > 0.04) {
        this.audio.playFlipper(leftDown);
        this.lastLeftFlipSound = now;
        if (leftDown) this.cameras.main.shake(30, 0.0012);
      }
      if (rightDown !== this.prevRightDown && now - this.lastRightFlipSound > 0.04) {
        this.audio.playFlipper(rightDown);
        this.lastRightFlipSound = now;
        if (rightDown) this.cameras.main.shake(30, 0.0012);
      }
      this.prevLeftDown = leftDown;
      this.prevRightDown = rightDown;

      this.physicsEngine.setFlippersPressed(leftDown, rightDown);

      if (this.plungerHeld && this.physicsEngine.isBallInShooter()) {
        this.plungerCharge = Math.min(1, this.plungerCharge + rawDt * 1.45);
      } else if (!this.plungerHeld) {
        this.plungerCharge = Math.max(0, this.plungerCharge - rawDt * 6);
      }

      const events = this.physicsEngine.step(rawDt);

      if (events.gateClosed) {
        this.gateFlash = 1;
        this.audio.playGateLatch();
        this.spawnBurst(
          (SLIDER_GATE.x1 + SLIDER_GATE.x2) / 2,
          (SLIDER_GATE.y1 + SLIDER_GATE.y2) / 2,
          0xffb347,
          12,
          true
        );
      }

      for (const wh of events.wallHits) {
        this.audio.playWallHit(wh.intensity);
        if (wh.intensity > 0.45) this.spawnBurst(wh.x, wh.y, 0xd9b382, 4, false);
      }

      for (const fh of events.flipperHits) {
        this.flipperFlash[fh.side] = 1;
        this.audio.playWallHit(Math.max(0.35, fh.intensity));
        this.spawnBurst(fh.x, fh.y, 0xffd1d3, 6, false);
      }

      for (const sh of events.slingshotHits) {
        this.slingshotFlash[sh.side] = 1;
        this.idleTime = 0;
        this.combo = Math.min(5, Math.round((this.combo + 0.05) * 100) / 100);
        if (this.combo > this.peakCombo) this.peakCombo = this.combo;
        const chipDmg = Math.max(
          10,
          Math.round((12 + this.base * 0.25) * this.mult * this.combo)
        );
        this.score += chipDmg;
        this.hp = Math.max(0, this.hp - chipDmg);
        this.stageDamage += chipDmg;
        this.lastDamage = chipDmg;
        this.lastWasCrit = false;
        this.hitFlashSeq += 1;
        this.audio.playBumper('s', Math.min(4, this.combo), false);
        this.spawnRing(sh.x, sh.y, 0x4ae3ff, 0.25, 0.95, 0.26);
        this.spawnBurst(sh.x, sh.y, 0x62d4ff, 10, false);
        this.spawnFloatingText(sh.x, sh.y - 20, `+${chipDmg}`, '#8de8ff', 15);
        this.cameras.main.shake(55, 0.003);
        if (this.hp <= 0) {
          this.triggerStageClear();
          break;
        }
      }

      for (const bh of events.bumperHits) {
        this.handleBumperHit(bh.bumperId, bh.nx, bh.ny);
      }

      for (const boost of events.boostHits) {
        const vis = this.bumperVisuals.get(boost.bumperId);
        if (vis) vis.pulse = 1.2;
        this.idleTime = 0;
        this.combo = Math.min(5, Math.round((this.combo + 0.15) * 100) / 100);
        if (this.combo > this.peakCombo) this.peakCombo = this.combo;
        const dmg = Math.round((22 + this.base * 0.5) * this.mult * this.combo);
        this.score += dmg;
        this.hp = Math.max(0, this.hp - dmg);
        this.stageDamage += dmg;
        this.lastDamage = dmg;
        this.lastWasCrit = false;
        this.hitFlashSeq += 1;
        this.audio.playBoost();
        this.spawnRing(boost.x, boost.y, 0x38f59a, 0.25, 1.55, 0.35);
        this.spawnBurst(boost.x, boost.y, 0x62ffbb, 16, true);
        this.spawnFloatingText(boost.x, boost.y - 24, `BOOST! +${dmg}`, '#62ffbb', 18);
        this.cameras.main.shake(65, 0.0045);
        if (this.hp <= 0) {
          this.triggerStageClear();
          break;
        }
      }

      // Fixed Pod Entry Tube enters the raised Space Cadet mini-pinball pod!
      if (
        this.miniPodState.phase === 'off' &&
        events.podEntryHits.length > 0 &&
        this.mode === 'PLAYING'
      ) {
        const p = events.podEntryHits[0];
        this.enterMiniPod(-1, p.x, p.y);
      }

      // Player-placed Teleporter Pair jumps the ball directly between linked Pad A <-> Pad B!
      for (const w of events.warpHits) {
        const vFrom = this.bumperVisuals.get(w.fromId);
        const vTo = this.bumperVisuals.get(w.toId);
        if (vFrom) vFrom.pulse = 1.3;
        if (vTo) vTo.pulse = 1.3;
        const arcColor = this.getTeleporterColor(w.pairId);
        this.teleportArcs.push({
          x1: w.fromX,
          y1: w.fromY,
          x2: w.toX,
          y2: w.toY,
          life: 0.42,
          maxLife: 0.42,
          color: arcColor,
        });
        this.trailHistory.length = 0;
        this.idleTime = 0;
        this.combo = Math.min(5, Math.round((this.combo + 0.14) * 100) / 100);
        if (this.combo > this.peakCombo) this.peakCombo = this.combo;
        const dmg = Math.round((32 + this.base * 0.55) * this.mult * this.combo);
        this.score += dmg;
        this.hp = Math.max(0, this.hp - dmg);
        this.stageDamage += dmg;
        this.lastDamage = dmg;
        this.lastWasCrit = false;
        this.hitFlashSeq += 1;

        this.audio.playWarpEnter();
        this.spawnRing(w.fromX, w.fromY, arcColor, 0.25, 1.5, 0.3);
        this.spawnBurst(w.fromX, w.fromY, arcColor, 14, true);
        this.spawnRing(w.toX, w.toY, arcColor, 0.25, 1.75, 0.36);
        this.spawnBurst(w.toX, w.toY, 0xffffff, 16, true);
        this.spawnFloatingText(w.toX, w.toY - 26, `WARP! +${dmg}`, '#d8b4fe', 18);
        this.cameras.main.shake(60, 0.004);
        if (this.hp <= 0) {
          this.triggerStageClear();
          break;
        }
      }

      if (this.mode === 'PLAYING') this.stepTunnel(rawDt);

      if (this.miniPodState.phase !== 'off' && this.mode === 'PLAYING') {
        this.stepMiniPod(rawDt);
      }

      if (this.mode === 'PLAYING' && this.miniPodState.phase === 'off' && this.tunnelT === null) {
        this.idleTime += rawDt;
        if (this.idleTime > 2) {
          this.combo = Math.max(1, this.combo - 0.5 * rawDt);
          this.lastComboTier = Math.max(1, Math.floor(this.combo));
        }

        if (this.ballSaveAvailable && this.physicsEngine.isGateClosed()) {
          this.ballSaveTimer += rawDt;
          if (this.ballSaveTimer >= 3.8) this.ballSaveAvailable = false;
        }

        const b = this.physicsEngine.getBallState();
        const isStuck = isRescueCandidate(
          b, [leftDown, rightDown], this.physicsEngine.getFlipperAngles(), this.flipperLength,
        );
        this.stillTimer = isStuck ? this.stillTimer + rawDt : 0;
        if (this.stillTimer > RESCUE_DELAY_SECONDS) {
          const { vx, vy } = getRescueNudge(b.x);
          this.physicsEngine.applyNudge(vx, vy);
          this.stillTimer = 0;
          this.audio.playNudge();
          this.spawnFloatingText(b.x, b.y - 30, 'BALL UNSTUCK', '#8b96c4', 18);
        }

        if (b.y > TABLE_H + 34) this.handleBallDrain();
      } else {
        this.stillTimer = 0;
      }
    }

    this.updateEffects(rawDt);
    this.renderWorld();

    this.snapshotAccum += rawDt;
    if (this.snapshotAccum >= 0.05) {
      this.snapshotAccum = 0;
      this.emitSnapshot(false);
    }
  }

  private enterMiniPod(sourceTubeId: number, tx: number, ty: number): void {
    this.physicsEngine.setBallSuspended(true);
    this.ballSprite.setVisible(false);
    this.ballShadow.setVisible(false);
    this.trailHistory.length = 0;

    this.miniPodState = {
      phase: 'bounce',
      bx: MINI_POD.cx,
      by: MINI_POD.cy + 36,
      vx: (Math.random() > 0.5 ? 1 : -1) * 235,
      vy: -310,
      timer: 0,
      hits: 0,
      bumperPulse: [0, 0, 0],
      rampT: 0,
      sourceTubeId,
    };

    this.audio.playWarpEnter();
    this.spawnRing(tx, ty, 0xc084fc, 0.25, 1.9, 0.45);
    this.spawnBurst(tx, ty, 0xd8b4fe, 22, true);
    this.spawnFloatingText(tx, ty - 26, 'WARP POD!', '#d8b4fe', 20);
    this.screenFlashAlpha = Math.max(this.screenFlashAlpha, 0.14);
  }

  private stepMiniPod(dt: number): void {
    const pod = this.miniPodState;
    for (let i = 0; i < 3; i++) {
      pod.bumperPulse[i] = Math.max(0, pod.bumperPulse[i] - dt * 6);
    }

    if (pod.phase === 'bounce') {
      pod.timer += dt;
      pod.bx += pod.vx * dt;
      pod.by += pod.vy * dt;

      const ballR = 5;
      const minX = MINI_POD.cx - MINI_POD.w / 2 + 4 + ballR;
      const maxX = MINI_POD.cx + MINI_POD.w / 2 - 4 - ballR;
      const minY = MINI_POD.cy - MINI_POD.h / 2 + 4 + ballR;
      const maxY = MINI_POD.cy + MINI_POD.h / 2 - 4 - ballR;

      if (pod.bx < minX) {
        pod.bx = minX;
        pod.vx = Math.abs(pod.vx) * 1.02;
      } else if (pod.bx > maxX) {
        pod.bx = maxX;
        pod.vx = -Math.abs(pod.vx) * 1.02;
      }
      if (pod.by < minY) {
        pod.by = minY;
        pod.vy = Math.abs(pod.vy) * 1.02;
      } else if (pod.by > maxY) {
        pod.by = maxY;
        pod.vy = -Math.abs(pod.vy) * 1.02;
      }

      // Live bouncy collisions against the 3 mini blue-and-white bumpers inside the raised pod!
      for (let i = 0; i < MINI_POD.bumpers.length; i++) {
        const mb = MINI_POD.bumpers[i];
        const dx = pod.bx - mb.x;
        const dy = pod.by - mb.y;
        const dist = Math.hypot(dx, dy);
        const minDist = mb.r + ballR;
        if (dist < minDist) {
          const nx = dist > 0.01 ? dx / dist : 1;
          const ny = dist > 0.01 ? dy / dist : 0;
          pod.bx = mb.x + nx * (minDist + 1);
          pod.by = mb.y + ny * (minDist + 1);
          const speed = Math.min(430, Math.max(290, Math.hypot(pod.vx, pod.vy) * 1.05));
          const jitter = (Math.random() - 0.5) * 0.45;
          const ca = Math.atan2(ny, nx) + jitter;
          pod.vx = Math.cos(ca) * speed;
          pod.vy = Math.sin(ca) * speed;
          pod.bumperPulse[i] = 1;
          pod.hits += 1;

          this.idleTime = 0;
          this.combo = Math.min(5, Math.round((this.combo + 0.08) * 100) / 100);
          if (this.combo > this.peakCombo) this.peakCombo = this.combo;
          const dmg = Math.round((24 + this.base * 0.4) * this.mult * this.combo);
          this.score += dmg;
          this.hp = Math.max(0, this.hp - dmg);
          this.stageDamage += dmg;
          this.lastDamage = dmg;
          this.lastWasCrit = false;
          this.hitFlashSeq += 1;

          this.audio.playBumper('t', Math.min(4.5, this.combo), false);
          this.spawnBurst(mb.x, mb.y, 0x9bd8ff, 9, false);
          this.spawnFloatingText(mb.x + 8, mb.y - 16, `+${dmg}`, '#d8b4fe', 15);
          this.cameras.main.shake(45, 0.0025);

          if (this.hp <= 0) {
            this.triggerStageClear();
            return;
          }
        }
      }

      if (pod.timer >= 2.1 || pod.hits >= 9) {
        pod.phase = 'ramp';
        pod.rampT = 0;
        this.audio.playWarpExit();
      }
      return;
    }

    if (pod.phase === 'ramp') {
      pod.rampT += dt * 2.5;
      const t = Math.min(1, pod.rampT);
      const pt = getPodRampPoint(t);
      pod.bx = pt.x;
      pod.by = pt.y;
      if (t >= 1) {
        pod.phase = 'off';
        this.trailHistory.length = 0;
        this.ballSprite.setVisible(true);
        this.ballShadow.setVisible(true);
        // Smoothly roll out along the curved ramp's exact down-right tangent straight into flipper range
        this.physicsEngine.teleportAndLaunch(MINI_POD.exitEnd.x, MINI_POD.exitEnd.y, 0, 180);
        this.spawnRing(MINI_POD.exitEnd.x, MINI_POD.exitEnd.y, 0xc084fc, 0.2, 1.15, 0.3);
        this.spawnBurst(MINI_POD.exitEnd.x, MINI_POD.exitEnd.y, 0xe8d9ff, 12, false);
        this.spawnFloatingText(MINI_POD.exitEnd.x, MINI_POD.exitEnd.y - 22, 'POD EXIT!', '#d8b4fe', 16);
      }
    }
  }

  private renderMiniPod(): void {
    const pg = this.podGfx;
    pg.clear();
    const pod = this.miniPodState;
    const active = pod.phase !== 'off';

    const px = MINI_POD.cx - MINI_POD.w / 2;
    const py = MINI_POD.cy - MINI_POD.h / 2;

    drawTube(pg, getPodRampPoint, this.ambientTime);
    drawPortal(pg, MINI_POD.exitEnd, 9, this.ambientTime);
    drawChamber(pg, px, py, MINI_POD.w, MINI_POD.h, MINI_POD.entry, this.ambientTime, active);

    MINI_POD.bumpers.forEach((mb, i) => {
      const pulse = active ? pod.bumperPulse[i] : 0;
      drawPixelBumper(pg, mb.x, mb.y, mb.r + pulse * 4, pulse > 0.1, active ? 1 : 0.85);
    });

    drawFeatures(pg, this.ambientTime, this.tunnelT);
    for (const b of FIXED_BUMPERS) {
      const pulse = this.fixedPulse.get(b.id) ?? 0;
      drawOrangeBumper(pg, b.x, b.y, b.radius + pulse * 3, pulse > 0.3);
      this.fixedPulse.set(b.id, Math.max(0, pulse - 0.08));
    }

    if (!active) return;

    // 5. Standout solar-gold mini-ball bouncing inside pod / sliding down the curved ramp
    pg.fillStyle(0xff8c1a, 0.45);
    pg.fillCircle(pod.bx, pod.by, 8);
    pg.fillStyle(0x4f1200, 0.95);
    pg.fillCircle(pod.bx, pod.by, 5.5);
    pg.fillStyle(0xffb72b, 1);
    pg.fillCircle(pod.bx, pod.by, 4.8);
    pg.fillStyle(0xfff59d, 0.95);
    pg.fillCircle(pod.bx - 1.8, pod.by - 2, 2);
  }

  private updateEffects(dt: number): void {
    for (const vis of this.bumperVisuals.values()) {
      if (vis.pulse > 0) vis.pulse = Math.max(0, vis.pulse - dt * 5.2);
      if (vis.def.type === 't') {
        vis.cap.rotation += dt * (1.8 + vis.pulse * 4.5);
      }
      const isSelected =
        (this.arranging || this.mode === 'LOADOUT') && vis.def.id === this.selectedBumperId;
      const selBoost = isSelected ? 1.09 + Math.sin(this.ambientTime * 10) * 0.04 : 1;
      vis.container.setScale(selBoost + vis.pulse * 0.24);
      vis.flash.setAlpha(vis.pulse * 0.72);
      const baseAlpha =
        vis.def.type === 'm'
          ? 0.34
          : vis.def.type === 'c'
            ? 0.38
            : vis.def.type === 'b'
              ? 0.42
              : vis.def.type === 't'
                ? 0.46
                : 0.28;
      vis.halo.setAlpha(isSelected ? 0.88 : baseAlpha + vis.pulse * 0.65);
    }

    for (let i = this.teleportArcs.length - 1; i >= 0; i--) {
      this.teleportArcs[i].life -= dt;
      if (this.teleportArcs[i].life <= 0) this.teleportArcs.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.text.y += f.vy * dt;
      f.vy *= 0.94;
      f.text.setAlpha(Math.max(0, Math.min(1, f.life / (f.maxLife * 0.55))));
      if (f.life <= 0) {
        f.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const r = this.shockRings[i];
      r.life -= dt;
      const p = 1 - Math.max(0, r.life / r.maxLife);
      const eased = 1 - Math.pow(1 - p, 3);
      r.sprite.setScale(r.startScale + (r.endScale - r.startScale) * eased);
      r.sprite.setAlpha((1 - p) * 0.88);
      if (r.life <= 0) {
        r.sprite.destroy();
        this.shockRings.splice(i, 1);
      }
    }
  }

  private renderGridOverlay(): void {
    const gg = this.gridGfx;
    gg.clear();

    const interactive =
      this.mode === 'LOADOUT' ||
      this.mode === 'PLACE' ||
      (this.arranging && this.mode === 'READY');

    if (!interactive) return;

    const activeBrush = this.mode === 'PLACE' ? this.placingType : this.selectedShopType;
    const movingDef =
      this.selectedBumperId !== null
        ? this.bumpers.find((b) => b.id === this.selectedBumperId) ?? null
        : null;
    const activeType =
      this.pendingWarpPairId !== null ? 't' : movingDef ? movingDef.type : activeBrush;
    const accent =
      activeType === 'm'
        ? 0xff9d3a
        : activeType === 'c'
          ? 0xffe14d
          : activeType === 'b'
            ? 0x38f59a
            : activeType === 't'
              ? this.getTeleporterColor(this.pendingWarpPairId ?? undefined)
              : 0x2de3e8;

    // 1. Placement bounding box frame (only visible during loadout, upgrade placement, or arranging)
    gg.fillStyle(0x0c1430, 0.28);
    gg.fillRoundedRect(PLACE_BOX.x, PLACE_BOX.y, PLACE_BOX.w, PLACE_BOX.h, 14);
    gg.lineStyle(2, 0x62d4ff, 0.62);
    gg.strokeRoundedRect(PLACE_BOX.x, PLACE_BOX.y, PLACE_BOX.w, PLACE_BOX.h, 14);
    const brk = 18;
    const { x: bx, y: by, w: bw, h: bh } = PLACE_BOX;
    gg.lineStyle(2.4, 0xda3844, 0.85);
    gg.lineBetween(bx, by + 6, bx, by + brk);
    gg.lineBetween(bx + 6, by, bx + brk, by);
    gg.lineBetween(bx + bw - brk, by, bx + bw - 6, by);
    gg.lineBetween(bx + bw, by + 6, bx + bw, by + brk);
    gg.lineBetween(bx, by + bh - brk, bx, by + bh - 6);
    gg.lineBetween(bx + 6, by + bh, bx + brk, by + bh);
    gg.lineBetween(bx + bw - brk, by + bh, bx + bw - 6, by + bh);
    gg.lineBetween(bx + bw, by + bh - brk, bx + bw, by + bh - 6);

    // 1b. Subtle no-place zone around the mini-pinball pod, entry tube, and curved exit mouth
    const podTop = MINI_POD.entry.y - MINI_POD.entry.r - 8;
    const podBottom = MINI_POD.cy + MINI_POD.h / 2 + 8;
    const podLeft = MINI_POD.cx - MINI_POD.w / 2 - 8;
    const podWidth = MINI_POD.w + 16;
    gg.fillStyle(0xff4d5a, 0.08);
    gg.fillRoundedRect(podLeft, podTop, podWidth, podBottom - podTop, 20);
    gg.lineStyle(1.4, 0xff6b78, 0.45);
    gg.strokeRoundedRect(podLeft, podTop, podWidth, podBottom - podTop, 20);
    gg.lineStyle(1.4, 0xff6b78, 0.36);
    gg.strokeCircle(MINI_POD.exitEnd.x + 14, MINI_POD.exitEnd.y + 12, 26);

    // 1c. Subtle link lines connecting paired Teleporter pads
    const seenPairs = new Set<number>();
    for (const b of this.bumpers) {
      if (b.type !== 't' || b.pairId === undefined || seenPairs.has(b.pairId)) continue;
      seenPairs.add(b.pairId);
      const partner = this.bumpers.find(
        (other) => other.id !== b.id && other.type === 't' && other.pairId === b.pairId
      );
      if (partner) {
        gg.lineStyle(2.2, this.getTeleporterColor(b.pairId), 0.55);
        gg.lineBetween(b.x, b.y, partner.x, partner.y);
      }
    }

    // 2. Subtle minimum-spacing halos around every placed module so gap rule is immediately visual!
    for (const b of this.bumpers) {
      const isSelected = b.id === this.selectedBumperId;
      if (isSelected) {
        gg.fillStyle(0xffe14d, 0.22);
        gg.fillCircle(b.x, b.y, b.radius + 6);
        gg.lineStyle(2.4, 0xffe14d, 0.95);
        gg.strokeCircle(b.x, b.y, b.radius + 6);
      } else {
        gg.lineStyle(1, 0x9ab8ff, 0.24);
        gg.strokeCircle(b.x, b.y, b.radius + MIN_MODULE_GAP * 0.5);
      }
      if (b.type === 'b') {
        const ang = getBoostAngle(b);
        const len = 34;
        const ex = b.x + Math.cos(ang) * len;
        const ey = b.y + Math.sin(ang) * len;
        gg.lineStyle(2, 0x62ffbb, isSelected ? 0.95 : 0.62);
        gg.lineBetween(b.x, b.y, ex, ey);
        const head = 7;
        gg.lineBetween(ex, ey, ex - Math.cos(ang - 0.5) * head, ey - Math.sin(ang - 0.5) * head);
        gg.lineBetween(ex, ey, ex - Math.cos(ang + 0.5) * head, ey - Math.sin(ang + 0.5) * head);
      }
    }

    // 3. Live ghost module under cursor with green/accent VALID or crimson BLOCKED ring
    if (!this.hoveredPos) return;
    const canBuyMore =
      this.mode === 'PLACE' ||
      this.pendingWarpPairId !== null ||
      movingDef !== null ||
      (this.mode === 'LOADOUT' &&
        activeBrush !== null &&
        (activeBrush === 't'
          ? this.bumpers.length + 2 <= STARTER_MAX_ITEMS
          : this.bumpers.length < STARTER_MAX_ITEMS) &&
        this.coins >= getModuleCost(activeBrush)) ||
      (this.mode === 'READY' &&
        activeBrush !== null &&
        (activeBrush === 't'
          ? this.bumpers.length + 2 <= this.currentMaxModules()
          : this.bumpers.length < this.currentMaxModules()) &&
        this.coins >= getModuleCost(activeBrush));

    if (!activeType || !canBuyMore) return;

    const r = movingDef ? movingDef.radius : this.currentModuleRadius(activeType);
    const check = isValidModulePlacement(
      this.hoveredPos.x,
      this.hoveredPos.y,
      r,
      this.bumpers,
      movingDef ? movingDef.id : null
    );

    const ringCol = check.valid ? accent : 0xff4d5a;
    gg.fillStyle(ringCol, check.valid ? 0.28 : 0.22);
    gg.fillCircle(this.hoveredPos.x, this.hoveredPos.y, r);
    gg.lineStyle(2.4, ringCol, 0.95);
    gg.strokeCircle(this.hoveredPos.x, this.hoveredPos.y, r);

    // Outer minimum-gap clearance indicator ring
    gg.lineStyle(1.2, ringCol, check.valid ? 0.45 : 0.72);
    gg.strokeCircle(this.hoveredPos.x, this.hoveredPos.y, r + MIN_MODULE_GAP * 0.5);

    if (activeType === 'b' && check.valid) {
      const ang = movingDef
        ? getBoostAngle(movingDef)
        : this.boostPreviewAngle ?? getBoostAimAngle(this.hoveredPos.x, this.hoveredPos.y);
      const len = 42;
      const ex = this.hoveredPos.x + Math.cos(ang) * len;
      const ey = this.hoveredPos.y + Math.sin(ang) * len;
      gg.lineStyle(2.4, 0x62ffbb, 0.92);
      gg.lineBetween(this.hoveredPos.x, this.hoveredPos.y, ex, ey);
      const head = 8;
      gg.lineBetween(ex, ey, ex - Math.cos(ang - 0.5) * head, ey - Math.sin(ang - 0.5) * head);
      gg.lineBetween(ex, ey, ex - Math.cos(ang + 0.5) * head, ey - Math.sin(ang + 0.5) * head);
    }

    // Live tether preview when placing Pad B of a Teleporter pair!
    if (this.pendingWarpPairId !== null) {
      const anchor = this.getPendingWarpAnchor();
      if (anchor) {
        gg.lineStyle(2.4, this.getTeleporterColor(this.pendingWarpPairId), check.valid ? 0.85 : 0.45);
        gg.lineBetween(anchor.x, anchor.y, this.hoveredPos.x, this.hoveredPos.y);
      }
    }

    // Conflict tether line straight to the too-close neighbor
    if (!check.valid && check.conflict) {
      gg.lineStyle(2, 0xff4d5a, 0.9);
      gg.lineBetween(this.hoveredPos.x, this.hoveredPos.y, check.conflict.x, check.conflict.y);
      gg.lineStyle(2, 0xff4d5a, 0.85);
      gg.strokeCircle(check.conflict.x, check.conflict.y, check.conflict.radius + 4);
    }
  }

  private renderWorld(): void {
    this.renderGridOverlay();

    const g = this.dynamicGfx;
    g.clear();

    // Live Space Cadet Center Mission Ring Lamps at (223.5, 572)
    const ringX = 223.5;
    const ringY = 572;
    const dmgFrac = Math.max(0, Math.min(1, 1 - this.hp / Math.max(1, this.hpMax)));
    const litInnerCount = Math.round(dmgFrac * 8);
    const activeOuter = Math.floor(Math.min(18, Math.max(1, (this.combo - 1) * 4.5)));

    // Yellow Bonus / Ball-Save circular lamp nested inside the violet starburst crest
    const saveActive =
      this.mode === 'PLAYING' && this.ballSaveAvailable && this.ballSaveTimer < 3.8;
    const saveBlink = saveActive
      ? this.ballSaveTimer > 2.2
        ? Math.sin(this.ambientTime * 22) > 0
        : true
      : false;
    g.fillStyle(0x160c24, 0.95);
    g.fillCircle(223.5, 738, 12.5);
    g.fillStyle(saveBlink ? 0xffe13a : 0x5c5b1c, saveBlink ? 0.98 : 0.88);
    g.fillCircle(223.5, 738, 9.8);
    if (saveBlink) {
      g.fillStyle(0xfffbe0, 0.85);
      g.fillCircle(221, 735.5, 3.6);
    }
    g.lineStyle(1.8, saveBlink ? 0xfff3b0 : 0x261a38, 0.9);
    g.strokeCircle(223.5, 738, 10.6);

    // Shooter lane animated chase chevrons
    const waiting =
      this.physicsEngine.isBallInShooter() &&
      (this.mode === 'READY' || this.mode === 'PLAYING');
    if (waiting) {
      for (let i = 0; i < 8; i++) {
        const y = 665 - i * 54;
        const phase = (this.ambientTime * 5.2 - i * 0.42) % 2.4;
        const bright = phase > 0 && phase < 0.72 ? 0.92 : 0.18;
        g.lineStyle(2.5, this.plungerCharge > 0.2 ? 0xff7b47 : 0x4ae3ff, bright);
        g.beginPath();
        g.moveTo(446, y + 6);
        g.lineTo(453.5, y - 3);
        g.lineTo(461, y + 6);
        g.strokePath();
      }
    }

    drawPlunger(g, this.plungerCharge, this.plungerReleaseBounce);

    // Drain slopes rendered before table rails so side walls (x=10 / x=437) cleanly cap the outer ends
    for (const seg of this.tableWalls) {
      if (!seg.isDrainSlope) continue;
      const dx = seg.x2 - seg.x1;
      const dy = seg.y2 - seg.y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      // Upward-pointing unit normal toward the playfield regardless of slope direction
      let nx = -uy;
      let ny = ux;
      if (ny > 0) {
        nx = -nx;
        ny = -ny;
      }
      const absUx = Math.max(0.25, Math.abs(ux));
      const drawSlopeBar = (halfW: number, ox: number, oy: number, color: number, alpha: number) => {
        const yOff = halfW / absUx;
        g.fillStyle(color, alpha);
        g.beginPath();
        g.moveTo(seg.x1 + ox, seg.y1 + oy - yOff);
        g.lineTo(seg.x1 + ox, seg.y1 + oy + yOff);
        g.lineTo(seg.x2 + ox - nx * halfW, seg.y2 + oy - ny * halfW);
        g.lineTo(seg.x2 + ox + nx * halfW, seg.y2 + oy + ny * halfW);
        g.closePath();
        g.fillPath();
      };
      // Match drawClassicFlipper outer shadow, dark-crimson collar, red trim, and cream/white top core
      drawSlopeBar(FLIPPER_PIVOT_RADIUS + 4.2, 0, 4, 0x040610, 0.62);
      drawSlopeBar(FLIPPER_PIVOT_RADIUS + 2.0, 0, 0, 0xb5121d, 1);
      drawSlopeBar(FLIPPER_PIVOT_RADIUS + 0.8, 0, -0.4, 0xff5a5f, 1);
      drawSlopeBar(FLIPPER_PIVOT_RADIUS - 2.5, 0, 0.4, 0x4a3a8c, 1);
      drawSlopeBar(FLIPPER_PIVOT_RADIUS - 6, 0, -0.3, 0x2b2158, 1);
      // Bright specular strip right along the top rolling edge meeting the flipper pivot cap cleanly
      const specHalf = FLIPPER_PIVOT_RADIUS - 1.4;
      g.lineStyle(2, 0xffffff, 0.92);
      g.lineBetween(
        seg.x1,
        seg.y1 - specHalf / absUx,
        seg.x2 + nx * specHalf,
        seg.y2 + ny * specHalf
      );
    }

    // Table rails — deep shadow, brushed gunmetal steel core, crimson inner accent trim, silver highlight
    g.lineStyle(12, 0x050712, 0.88);
    for (const seg of this.tableWalls) {
      if (!seg.isDrainSlope) g.lineBetween(seg.x1, seg.y1 + 2, seg.x2, seg.y2 + 2);
    }
    g.lineStyle(8.2, 0x5c6678, 1);
    for (const seg of this.tableWalls) {
      if (!seg.isDrainSlope) g.lineBetween(seg.x1, seg.y1, seg.x2, seg.y2);
    }
    g.lineStyle(3.2, 0xc92a36, 0.85);
    for (const seg of this.tableWalls) {
      if (!seg.isOrbit && !seg.isDrainSlope) {
        g.lineBetween(seg.x1, seg.y1 + 1.4, seg.x2, seg.y2 + 1.4);
      }
    }
    g.lineStyle(2.2, 0xdde5f6, 0.92);
    for (const seg of this.tableWalls) {
      if (!seg.isDrainSlope) g.lineBetween(seg.x1, seg.y1 - 1.2, seg.x2, seg.y2 - 1.2);
    }

    // Brushed steel & crimson jewel posts at slope bends
    [
      [10, 660],
      [437, 660],
    ].forEach(([px, py]) => {
      g.fillStyle(0x283042, 1);
      g.fillCircle(px, py, 7.2);
      g.fillStyle(0xc8d2e6, 1);
      g.fillCircle(px, py, 5.2);
      g.fillStyle(0xd92638, 0.95);
      g.fillCircle(px, py, 2.4);
    });

    // End cap bolt at wrapped shooter inner divider tip
    g.fillStyle(0xc8d2e6, 1);
    g.fillCircle(SLIDER_GATE.x2, SLIDER_GATE.y2, 4.8);
    g.fillStyle(0x2de3e8, 0.95);
    g.fillCircle(SLIDER_GATE.x2, SLIDER_GATE.y2, 2.2);

    // Animated radial automatic closing slider gate (gunmetal piston + crimson/amber bar)
    const gx1 = SLIDER_GATE.x1;
    const gy1 = SLIDER_GATE.y1;
    const gx2 = SLIDER_GATE.x2;
    const gy2 = SLIDER_GATE.y2;

    if (this.sliderProgress < 0.95) {
      g.lineStyle(2, 0x62d4ff, 0.36);
      for (let i = 0; i < 4; i++) {
        const a = i / 4;
        const b = (i + 0.55) / 4;
        g.lineBetween(
          gx1 + (gx2 - gx1) * a,
          gy1 + (gy2 - gy1) * a,
          gx1 + (gx2 - gx1) * b,
          gy1 + (gy2 - gy1) * b
        );
      }
    }

    if (this.sliderProgress > 0.02) {
      const tipX = gx1 + (gx2 - gx1) * this.sliderProgress;
      const tipY = gy1 + (gy2 - gy1) * this.sliderProgress;
      g.lineStyle(10, 0x050712, 0.78);
      g.lineBetween(gx1, gy1, tipX, tipY);
      g.lineStyle(7, 0x8b98b0, 1);
      g.lineBetween(gx1, gy1, tipX, tipY);
      g.lineStyle(2.5, this.gateFlash > 0.1 ? 0xffffff : 0xc92a36, 0.95);
      g.lineBetween(gx1, gy1, tipX, tipY);
      g.fillStyle(0xffe14d, 1);
      g.fillCircle(tipX, tipY, 3.8);
    }

    // Gunmetal housing turret on outer arch
    g.fillStyle(0x202636, 1);
    g.fillCircle(gx1, gy1, 7.2);
    g.lineStyle(2, 0xc8d2e6, 0.95);
    g.strokeCircle(gx1, gy1, 7.2);
    g.fillStyle(this.sliderProgress > 0.9 ? 0xff9d3a : 0x2de3e8, 0.95);
    g.fillCircle(gx1, gy1, 2.6);

    // Space Cadet marquee arch & orbit chase bulbs
    const isLastBall = this.mode === 'PLAYING' && this.balls === 1;
    this.archBulbs.forEach((b, i) => {
      let color = 0x4ae3ff;
      let alpha = 0.25;

      if (this.mode === 'STAGE_CLEAR') {
        color = i % 2 === 0 ? 0xffe14d : 0x4ae3ff;
        alpha = Math.sin(this.ambientTime * 24 + i) > 0 ? 1 : 0.3;
      } else if (this.mode === 'TITLE' || this.mode === 'LOADOUT') {
        const wave = Math.sin(this.ambientTime * 3.1 - i * 0.45);
        color = i % 3 === 0 ? 0x4ae3ff : i % 3 === 1 ? 0x3b7aff : 0xff9d3a;
        alpha = 0.25 + Math.max(0, wave) * 0.72;
      } else if (isLastBall) {
        color = 0xe5383b;
        alpha = 0.25 + Math.abs(Math.sin(this.ambientTime * 7 + i * 0.3)) * 0.7;
      } else {
        const speed = 4.2 + (this.combo - 1) * 2.5;
        const wave = Math.sin(this.ambientTime * speed - i * 0.52);
        color = this.combo >= 3.5 ? 0xffe14d : this.combo >= 2 ? 0xff9d3a : i % 2 === 0 ? 0x4ae3ff : 0x3b7aff;
        alpha = 0.24 + Math.max(0, wave) * 0.76;
      }

      b.dot.setFillStyle(color, alpha);
      b.dot.setScale(alpha > 0.7 ? 1.2 : 0.9);
    });

    // Live electric plasma flash on active triangular slingshot kickers when hit
    for (const sling of SLINGSHOTS) {
      const fl = this.slingshotFlash[sling.side];
      if (fl <= 0.02) continue;
      const [p0, p1, p2] = sling.pts;
      g.fillStyle(0x62e6ff, fl * 0.45);
      g.beginPath();
      g.moveTo(p0.x, p0.y);
      g.lineTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.closePath();
      g.fillPath();
      g.lineStyle(4.5, 0xffffff, fl * 0.95);
      g.lineBetween(p0.x, p0.y, p1.x, p1.y);
      g.lineStyle(8, 0x2de3e8, fl * 0.55);
      g.lineBetween(p0.x, p0.y, p1.x, p1.y);
    }

    // Brief neon energy tethers flashing between linked Teleporter pads on teleport!
    for (const arc of this.teleportArcs) {
      const frac = Math.max(0, arc.life / arc.maxLife);
      g.lineStyle(7, arc.color, frac * 0.45);
      g.lineBetween(arc.x1, arc.y1, arc.x2, arc.y2);
      g.lineStyle(2.4, 0xffffff, frac * 0.95);
      g.lineBetween(arc.x1, arc.y1, arc.x2, arc.y2);
    }

    this.renderFlippers();
    this.renderMiniPod();

    const ball = this.physicsEngine.getBallState();
    this.ballSprite.setPosition(ball.x, ball.y);
    this.ballShadow.setPosition(ball.x + 3, ball.y + 6);

    if (this.mode === 'PLAYING' && ball.speed > 55) {
      this.trailHistory.unshift({ x: ball.x, y: ball.y });
      if (this.trailHistory.length > this.trailSprites.length) this.trailHistory.pop();
    } else if (this.trailHistory.length > 0) {
      this.trailHistory.pop();
    }

    const trailColor =
      this.combo >= 3.5 ? 0xfff07a : this.combo >= 2 ? 0xff7b1a : 0xffba26;
    for (let i = 0; i < this.trailSprites.length; i++) {
      const tr = this.trailSprites[i];
      const pt = this.trailHistory[i];
      if (!pt) {
        tr.setVisible(false);
        continue;
      }
      const frac = 1 - i / this.trailSprites.length;
      tr.setVisible(true);
      tr.setPosition(pt.x, pt.y);
      tr.setTint(trailColor);
      tr.setScale(0.58 * frac);
      tr.setAlpha(0.62 * frac);
    }

    if (this.mode === 'READY' && !this.arranging && this.physicsEngine.isBallInShooter()) {
      this.launchHintText.setVisible(true);
      this.launchHintText.setAlpha(0.55 + 0.45 * Math.sin(this.ambientTime * 4.5));
    } else {
      this.launchHintText.setVisible(false);
    }
  }

  private renderFlippers(): void {
    const fg = this.flipperGfx;
    fg.clear();
    const [leftAngle, rightAngle] = this.physicsEngine.getFlipperAngles();
    const len = this.flipperLength;

    this.drawClassicFlipper(
      fg,
      FLIPPER_LEFT_PIVOT.x,
      FLIPPER_LEFT_PIVOT.y,
      leftAngle,
      1,
      len,
      this.flipperFlash[0]
    );
    this.drawClassicFlipper(
      fg,
      FLIPPER_RIGHT_PIVOT.x,
      FLIPPER_RIGHT_PIVOT.y,
      rightAngle,
      -1,
      len,
      this.flipperFlash[1]
    );
  }

  private drawClassicFlipper(
    fg: Phaser.GameObjects.Graphics,
    px: number,
    py: number,
    angle: number,
    dir: 1 | -1,
    len: number,
    flash: number
  ): void {
    const tipX = px + dir * len * Math.cos(angle);
    const tipY = py + dir * len * Math.sin(angle);
    drawPixelFlipper(fg, px, py, tipX, tipY, FLIPPER_PIVOT_RADIUS, FLIPPER_THICKNESS - 1.2, flash > 0.1);
  }

  private emitSnapshot(force: boolean): void {
    const { opponent, isBoss } = getOpponentForStage(this.stage);
    const upgrades: AcquiredUpgrade[] = Array.from(this.acquiredMap.entries()).map(
      ([id, entry]) => ({
        id,
        name: entry.def.name,
        count: entry.count,
        accent: entry.def.accent,
      })
    );

    if (force) this.snapshotAccum = 0;

    this.onSnapshot({
      mode: this.mode,
      stage: this.stage,
      isBoss,
      score: this.score,
      base: this.base,
      mult: this.mult,
      combo: this.combo,
      critChance: this.critChance,
      gravityScale: this.gravityMult * (1 + 0.03 * (this.stage - 1)),
      flipperLength: this.flipperLength,
      balls: Math.max(0, this.balls),
      maxBalls: this.maxBalls,
      hp: Math.max(0, this.hp),
      hpMax: this.hpMax,
      opponent,
      hitFlashSeq: this.hitFlashSeq,
      lastDamage: this.lastDamage,
      lastWasCrit: this.lastWasCrit,
      upgrades,
      offers: this.currentOffers,
      bestStage: this.bestStage,
      savedStage: this.savedStage,
      bestScore: this.bestScore,
      muted: this.audio.isMuted(),
      ballInShooter: this.physicsEngine ? this.physicsEngine.isBallInShooter() : false,
      ballSaveActive:
        this.mode === 'PLAYING' && this.ballSaveAvailable && this.ballSaveTimer < 3.8,
      nudgeReady: this.canNudge(),
      plungerCharge: this.plungerCharge,
      freeSlots: this.currentMaxModules() - this.bumpers.length,
      totalSlots: this.currentMaxModules(),
      coins: this.coins,
      stageCoinReward: this.stageCoinReward,
      starterPlacedCount: this.bumpers.length,
      starterMaxItems: STARTER_MAX_ITEMS,
      selectedShopType: this.selectedShopType,
      placingType: this.placingType,
      arranging: this.arranging,
      hasSelectedBumper: this.selectedBumperId !== null,
      pendingWarpPair: this.pendingWarpPairId !== null,
      stats: {
        peakCombo: this.peakCombo,
        totalCrits: this.totalCrits,
        totalHits: this.totalHits,
        stageDamage: this.stageDamage,
        isNewBestStage: this.isNewBestStage,
        isNewBestScore: this.isNewBestScore,
      },
    });
  }
}

export interface FlipHeroHandle {
  startRun: () => void;
  resumeRun: () => void;
  goToTitle: () => void;
  togglePause: () => void;
  toggleMute: () => void;
  toggleArrange: () => void;
  selectShopModule: (type: BumperType) => void;
  refundSelectedBumper: () => void;
  autoFillStarter: () => void;
  finishLoadout: () => void;
  autoPlaceBumper: () => void;
  selectUpgrade: (index: number) => void;
  triggerLaunch: (power?: number) => void;
  triggerNudge: (direction?: NudgeDirection) => void;
  setLeftFlipper: (pressed: boolean) => void;
  setRightFlipper: (pressed: boolean) => void;
  setPlungerHeld: (held: boolean) => void;
  destroy: () => void;
}

export function createFlipHeroGame(
  parent: HTMLElement,
  onSnapshot: (snap: HudSnapshot) => void
): FlipHeroHandle {
  const scene = new FlipHeroScene(onSnapshot);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: TABLE_W,
    height: TABLE_H,
    backgroundColor: '#090c1d',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      powerPreference: 'high-performance',
    },
    audio: {
      noAudio: true,
    },
    scene: [scene],
  });

  return {
    startRun: () => scene.startRun(),
    resumeRun: () => scene.resumeRun(),
    goToTitle: () => scene.goToTitle(),
    togglePause: () => scene.togglePause(),
    toggleMute: () => scene.toggleMute(),
    toggleArrange: () => scene.toggleArrange(),
    selectShopModule: (type: BumperType) => scene.selectShopModule(type),
    refundSelectedBumper: () => scene.refundSelectedBumper(),
    autoFillStarter: () => scene.autoFillStarter(),
    finishLoadout: () => scene.finishLoadout(),
    autoPlaceBumper: () => scene.autoPlaceBumper(),
    selectUpgrade: (i: number) => scene.selectUpgrade(i),
    triggerLaunch: (power?: number) => scene.triggerLaunch(power),
    triggerNudge: (direction = 'up') => scene.triggerNudge(direction),
    setLeftFlipper: (pressed: boolean) => scene.setExternalFlipper(0, pressed),
    setRightFlipper: (pressed: boolean) => scene.setExternalFlipper(1, pressed),
    setPlungerHeld: (held: boolean) => scene.setPlungerHeld(held),
    destroy: () => game.destroy(true),
  };
}
