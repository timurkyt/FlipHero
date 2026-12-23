import { FIXED_BUMPERS } from './features';
import {
  Circle,
  Edge,
  Polygon,
  RevoluteJoint,
  Vec2,
  World,
  type Body,
  type Contact,
} from 'planck';
import {
  archDistance,
  BALL_RADIUS,
  FLIPPER_BASE_LENGTH,
  FLIPPER_LEFT_PIVOT,
  FLIPPER_PIVOT_RADIUS,
  FLIPPER_REST_ANGLE,
  FLIPPER_RIGHT_PIVOT,
  FLIPPER_THICKNESS,
  FLIPPER_UP_ANGLE,
  MINI_POD,
  SHOOTER_INNER_RADIUS,
  SHOOTER_SPAWN,
  SLIDER_GATE,
  SLINGSHOTS,
  buildTableWalls,
  getBoostAimAngle,
  type BumperDef,
} from './types';

export const PHYSICS_SCALE = 30;
const FIXED_DT = 1 / 120;
const MAX_SPEED_PX = 1900;
const BUMPER_KICK_PX = 315;
const SLINGSHOT_KICK_PX = 385;
const BOOST_SPEED_PX = 1080;
const BUMPER_COOLDOWN_MS = 55;
const SLINGSHOT_COOLDOWN_MS = 95;
const BOOST_COOLDOWN_MS = 280;
const TELEPORT_COOLDOWN_MS = 620;
const POD_ENTRY_COOLDOWN_MS = 2600;

export function px2m(px: number): number {
  return px / PHYSICS_SCALE;
}

export function m2px(m: number): number {
  return m * PHYSICS_SCALE;
}

interface FixtureUserData {
  kind: 'ball' | 'wall' | 'gate' | 'flipper' | 'bumper' | 'slingshot' | 'boost' | 'warp' | 'podEntry';
  id?: number;
  side?: 0 | 1;
}

export interface PhysicsEvents {
  bumperHits: Array<{
    bumperId: number;
    x: number;
    y: number;
    nx: number;
    ny: number;
  }>;
  boostHits: Array<{
    bumperId: number;
    x: number;
    y: number;
    angle: number;
  }>;
  warpHits: Array<{
    fromId: number;
    toId: number;
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    pairId: number;
  }>;
  podEntryHits: Array<{
    x: number;
    y: number;
  }>;
  slingshotHits: Array<{
    side: 0 | 1;
    x: number;
    y: number;
    nx: number;
    ny: number;
  }>;
  wallHits: Array<{
    x: number;
    y: number;
    intensity: number;
  }>;
  flipperHits: Array<{
    side: 0 | 1;
    x: number;
    y: number;
    intensity: number;
  }>;
  gateClosed: boolean;
}

export class PinballPhysics {
  public readonly world: World;
  private ball: Body;
  private wallBody: Body;
  private gateBody: Body;
  private flippers: [Body, Body];
  private flipperJoints: [RevoluteJoint, RevoluteJoint];
  private bumperBodies = new Map<number, { body: Body; def: BumperDef }>();
  private bumperLastHit = new Map<number, number>();
  private slingshotLastHit: [number, number] = [-1000, -1000];
  private slingshotNormals: [Vec2, Vec2] = [new Vec2(0.8, -0.6), new Vec2(-0.8, -0.6)];
  private flipperLength = FLIPPER_BASE_LENGTH;
  private gateClosed = false;
  private gravityPx = 1300;
  private accumulator = 0;
  private elapsedMs = 0;

  private pendingBumperHits: PhysicsEvents['bumperHits'] = [];
  private pendingBoostHits: PhysicsEvents['boostHits'] = [];
  private pendingWarpHits: PhysicsEvents['warpHits'] = [];
  private pendingPodEntryHits: PhysicsEvents['podEntryHits'] = [];
  private pendingSlingshotHits: PhysicsEvents['slingshotHits'] = [];
  private pendingWallHits: PhysicsEvents['wallHits'] = [];
  private pendingFlipperHits: PhysicsEvents['flipperHits'] = [];
  private queuedKicks: Array<{ nx: number; ny: number; speedPx: number }> = [];
  private queuedBoosts: Array<{ vxPx: number; vyPx: number }> = [];
  private queuedTeleport: { x: number; y: number; vxPx: number; vyPx: number } | null = null;
  private warpPairLastHit = new Map<number, number>();
  private podEntryLastHit = -10000;
  private ballSuspended = false;

  constructor() {
    this.world = new World({
      gravity: new Vec2(0, px2m(this.gravityPx)),
      allowSleep: false,
    });

    // Build static table walls with low friction along curved launch orbit
    this.wallBody = this.world.createBody({ type: 'static' });
    const walls = buildTableWalls();
    for (const seg of walls) {
      if (seg.isDrainSlope) {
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
        const r = FLIPPER_PIVOT_RADIUS;
        // Bevel outer end vertically flush with the side wall (x=10 / x=437) so it never protrudes into the shooter lane
        const yOff = r / Math.max(0.25, Math.abs(ux));
        const ex = seg.x2;
        const ey = seg.y2;
        const verts = [
          new Vec2(px2m(seg.x1), px2m(seg.y1 - yOff)),
          new Vec2(px2m(seg.x1), px2m(seg.y1 + yOff)),
          new Vec2(px2m(ex - nx * r), px2m(ey - ny * r)),
          new Vec2(px2m(ex + nx * r), px2m(ey + ny * r)),
        ];
        // Ensure consistent CCW winding for Box2D/Planck
        const cross =
          (verts[1].x - verts[0].x) * (verts[2].y - verts[0].y) -
          (verts[1].y - verts[0].y) * (verts[2].x - verts[0].x);
        if (cross < 0) verts.reverse();
        this.wallBody.createFixture({
          shape: new Polygon(verts),
          restitution: 0.42,
          friction: 0.03,
          userData: { kind: 'wall' } as FixtureUserData,
        });
      } else {
        this.wallBody.createFixture({
          shape: new Edge(
            new Vec2(px2m(seg.x1), px2m(seg.y1)),
            new Vec2(px2m(seg.x2), px2m(seg.y2))
          ),
          restitution: seg.isOrbit ? 0.16 : 0.58,
          friction: seg.isOrbit ? 0.008 : 0.04,
          userData: { kind: 'wall' } as FixtureUserData,
        });
      }
    }

    // Fixed Pod Entry Tube sensor right above the raised mini-pinball pod
    const podSensor = this.world.createBody({
      type: 'static',
      position: new Vec2(px2m(MINI_POD.entry.x), px2m(MINI_POD.entry.y)),
    });
    podSensor.createFixture({
      shape: new Circle(px2m(MINI_POD.entry.r)),
      isSensor: true,
      userData: { kind: 'podEntry' } as FixtureUserData,
    });

    this.syncBumpers([]);

    // Build active Space Cadet triangular slingshot kickers flanking the lower slopes
    for (const sling of SLINGSHOTS) {
      const [p0, p1, p2] = sling.pts;
      const body = this.world.createBody({ type: 'static' });

      // Compute outward normal for active diagonal face (p0 -> p1) pointing toward center playfield
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      let nx = dy / len;
      let ny = -dx / len;
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      if (nx * (223.5 - mx) + ny * (520 - my) < 0) {
        nx = -nx;
        ny = -ny;
      }
      this.slingshotNormals[sling.side] = new Vec2(nx, ny);

      // Active kicker face
      body.createFixture({
        shape: new Edge(new Vec2(px2m(p0.x), px2m(p0.y)), new Vec2(px2m(p1.x), px2m(p1.y))),
        restitution: 0.94,
        friction: 0.02,
        userData: { kind: 'slingshot', side: sling.side } as FixtureUserData,
      });

      // Back & bottom triangle edges (bouncy side rails)
      body.createFixture({
        shape: new Edge(new Vec2(px2m(p1.x), px2m(p1.y)), new Vec2(px2m(p2.x), px2m(p2.y))),
        restitution: 0.52,
        friction: 0.04,
        userData: { kind: 'wall' } as FixtureUserData,
      });
      body.createFixture({
        shape: new Edge(new Vec2(px2m(p2.x), px2m(p2.y)), new Vec2(px2m(p0.x), px2m(p0.y))),
        restitution: 0.52,
        friction: 0.04,
        userData: { kind: 'wall' } as FixtureUserData,
      });
    }

    // Radial automatic closing slider gate at the top-left shooter exit
    this.gateBody = this.world.createBody({ type: 'static' });
    this.gateBody.createFixture({
      shape: new Edge(
        new Vec2(px2m(SLIDER_GATE.x1), px2m(SLIDER_GATE.y1)),
        new Vec2(px2m(SLIDER_GATE.x2), px2m(SLIDER_GATE.y2))
      ),
      restitution: 0.56,
      friction: 0.04,
      userData: { kind: 'gate' } as FixtureUserData,
    });
    this.gateBody.setActive(false);

    // Build flippers anchored to wallBody
    const left = this.createFlipper(0, FLIPPER_LEFT_PIVOT.x, FLIPPER_LEFT_PIVOT.y, this.flipperLength);
    const right = this.createFlipper(1, FLIPPER_RIGHT_PIVOT.x, FLIPPER_RIGHT_PIVOT.y, this.flipperLength);
    this.flippers = [left.body, right.body];
    this.flipperJoints = [left.joint, right.joint];

    // Build ball with CCD
    this.ball = this.createBall(SHOOTER_SPAWN.x, SHOOTER_SPAWN.y);

    this.setupContacts();
  }

  private createBall(x: number, y: number): Body {
    const body = this.world.createBody({
      type: 'dynamic',
      position: new Vec2(px2m(x), px2m(y)),
      bullet: true,
      fixedRotation: true,
      linearDamping: 0.025,
    });
    body.createFixture({
      shape: new Circle(px2m(BALL_RADIUS)),
      density: 2.0,
      restitution: 0.42,
      friction: 0.03,
      userData: { kind: 'ball' } as FixtureUserData,
    });
    return body;
  }

  private attachFlipperFixtures(body: Body, side: 0 | 1, lengthPx: number): void {
    const dir = side === 0 ? 1 : -1;
    const len = px2m(lengthPx);
    const rPivot = px2m(FLIPPER_PIVOT_RADIUS);
    const rTip = px2m(FLIPPER_THICKNESS - 1.5);

    // Pivot rounded cap
    body.createFixture({
      shape: new Circle(new Vec2(0, 0), rPivot),
      density: 9,
      restitution: 0.34,
      friction: 0.14,
      userData: { kind: 'flipper', side } as FixtureUserData,
    });

    // Tip rounded cap
    body.createFixture({
      shape: new Circle(new Vec2(dir * len, 0), rTip),
      density: 9,
      restitution: 0.38,
      friction: 0.14,
      userData: { kind: 'flipper', side } as FixtureUserData,
    });

    // Connecting tapered bar polygon (CCW winding)
    const verts =
      dir === 1
        ? [
            new Vec2(0, -rPivot),
            new Vec2(0, rPivot),
            new Vec2(len, rTip),
            new Vec2(len, -rTip),
          ]
        : [
            new Vec2(0, rPivot),
            new Vec2(0, -rPivot),
            new Vec2(-len, -rTip),
            new Vec2(-len, rTip),
          ];

    body.createFixture({
      shape: new Polygon(verts),
      density: 9,
      restitution: 0.36,
      friction: 0.14,
      userData: { kind: 'flipper', side } as FixtureUserData,
    });
  }

  private createFlipper(
    side: 0 | 1,
    pivotX: number,
    pivotY: number,
    lengthPx: number
  ): { body: Body; joint: RevoluteJoint } {
    const restAngle = side === 0 ? FLIPPER_REST_ANGLE : -FLIPPER_REST_ANGLE;
    const lowerAngle = side === 0 ? FLIPPER_UP_ANGLE : -FLIPPER_REST_ANGLE;
    const upperAngle = side === 0 ? FLIPPER_REST_ANGLE : -FLIPPER_UP_ANGLE;

    const body = this.world.createBody({
      type: 'dynamic',
      position: new Vec2(px2m(pivotX), px2m(pivotY)),
      angle: restAngle,
      bullet: true,
      angularDamping: 0.1,
    });

    this.attachFlipperFixtures(body, side, lengthPx);

    const joint = this.world.createJoint(
      new RevoluteJoint({
        bodyA: this.wallBody,
        bodyB: body,
        localAnchorA: new Vec2(px2m(pivotX), px2m(pivotY)),
        localAnchorB: new Vec2(0, 0),
        referenceAngle: 0,
        enableLimit: true,
        lowerAngle,
        upperAngle,
        enableMotor: true,
        maxMotorTorque: 4800,
        motorSpeed: side === 0 ? 15 : -15,
      })
    );

    if (!joint) {
      throw new Error('Failed to create flipper revolute joint');
    }

    return { body, joint };
  }

  public setFlipperLength(lengthPx: number): void {
    this.flipperLength = lengthPx;
    for (let side = 0 as 0 | 1; side <= 1; side = (side + 1) as 0 | 1) {
      const body = this.flippers[side];
      let fixture = body.getFixtureList();
      while (fixture) {
        const next = fixture.getNext();
        body.destroyFixture(fixture);
        fixture = next;
      }
      this.attachFlipperFixtures(body, side, lengthPx);
    }
  }

  public syncBumpers(placed: ReadonlyArray<BumperDef>): void {
    const bumpers: ReadonlyArray<BumperDef> = [...FIXED_BUMPERS, ...placed];
    const targetIds = new Set(bumpers.map((b) => b.id));
    for (const [id, entry] of this.bumperBodies.entries()) {
      if (!targetIds.has(id)) {
        this.world.destroyBody(entry.body);
        this.bumperBodies.delete(id);
        this.bumperLastHit.delete(id);
      }
    }

    for (const def of bumpers) {
      const existing = this.bumperBodies.get(def.id);
      if (existing && existing.def.radius !== def.radius) {
        this.world.destroyBody(existing.body);
        this.bumperBodies.delete(def.id);
      }
      const current = this.bumperBodies.get(def.id);
      if (!current) {
        const body = this.world.createBody({
          type: 'static',
          position: new Vec2(px2m(def.x), px2m(def.y)),
        });
        const isSensor = def.type === 'b' || def.type === 't';
        const kind: FixtureUserData['kind'] =
          def.type === 'b' ? 'boost' : def.type === 't' ? 'warp' : 'bumper';
        body.createFixture({
          shape: new Circle(px2m(def.radius)),
          isSensor,
          restitution: isSensor ? 0 : 0.96,
          friction: 0.02,
          userData: { kind, id: def.id } as FixtureUserData,
        });
        this.bumperBodies.set(def.id, { body, def });
      } else {
        current.body.setPosition(new Vec2(px2m(def.x), px2m(def.y)));
        current.def = def;
      }
    }
  }

  public setBallSuspended(suspended: boolean): void {
    this.ballSuspended = suspended;
    if (suspended) {
      this.ball.setLinearVelocity(new Vec2(0, 0));
      this.ball.setAngularVelocity(0);
      this.queuedKicks.length = 0;
      this.queuedBoosts.length = 0;
      this.queuedTeleport = null;
    }
  }

  public teleportAndLaunch(x: number, y: number, vxPx: number, vyPx: number): void {
    this.ballSuspended = false;
    this.ball.setPosition(new Vec2(px2m(x), px2m(y)));
    this.ball.setLinearVelocity(new Vec2(px2m(vxPx), px2m(vyPx)));
    this.ball.setAngularVelocity(0);
    this.ball.setAwake(true);
    this.gateClosed = true;
    this.gateBody.setActive(true);
    this.podEntryLastHit = this.elapsedMs;
  }

  public setGravityPx(gravityPx: number): void {
    this.gravityPx = gravityPx;
    this.world.setGravity(new Vec2(0, px2m(gravityPx)));
  }

  public getGravityPx(): number {
    return this.gravityPx;
  }

  public spawnBall(): void {
    this.ballSuspended = false;
    this.ball.setPosition(new Vec2(px2m(SHOOTER_SPAWN.x), px2m(SHOOTER_SPAWN.y)));
    this.ball.setLinearVelocity(new Vec2(0, 0));
    this.ball.setAngularVelocity(0);
    this.ball.setAwake(true);
    this.gateClosed = false;
    this.gateBody.setActive(false);
    this.pendingBumperHits.length = 0;
    this.pendingBoostHits.length = 0;
    this.pendingWarpHits.length = 0;
    this.pendingPodEntryHits.length = 0;
    this.pendingSlingshotHits.length = 0;
    this.pendingWallHits.length = 0;
    this.pendingFlipperHits.length = 0;
    this.queuedKicks.length = 0;
    this.queuedBoosts.length = 0;
    this.queuedTeleport = null;
    this.warpPairLastHit.clear();
    this.podEntryLastHit = -10000;
    this.accumulator = 0;
  }

  public isGateClosed(): boolean {
    return this.gateClosed;
  }

  public getBallState(): { x: number; y: number; vx: number; vy: number; speed: number } {
    const p = this.ball.getPosition();
    const v = this.ball.getLinearVelocity();
    const vx = m2px(v.x);
    const vy = m2px(v.y);
    return {
      x: m2px(p.x),
      y: m2px(p.y),
      vx,
      vy,
      speed: Math.hypot(vx, vy),
    };
  }

  public getFlipperAngles(): [number, number] {
    return [this.flippers[0].getAngle(), this.flippers[1].getAngle()];
  }

  public getFlipperLength(): number {
    return this.flipperLength;
  }

  public isBallInShooter(): boolean {
    const b = this.getBallState();
    return b.x > 438 && b.y > 410 && b.speed < 360;
  }

  public launchBall(power: number): boolean {
    if (!this.isBallInShooter()) return false;
    // Extra launch clearance so ball smoothly wraps past top center along the longer chute
    const minArchV = Math.sqrt(2 * this.gravityPx * 785) * 1.2;
    const clampedPower = Math.max(0.25, Math.min(1, power));
    const launchSpeedPx = Math.min(MAX_SPEED_PX - 15, minArchV * (0.94 + clampedPower * 0.13));
    this.ball.setLinearVelocity(new Vec2(0, -px2m(launchSpeedPx)));
    this.ball.setAwake(true);
    return true;
  }

  public applyNudge(vxPx: number, vyPx: number): void {
    const v = this.ball.getLinearVelocity();
    this.ball.setLinearVelocity(new Vec2(v.x + px2m(vxPx), Math.min(v.y, 0) + px2m(vyPx)));
    this.ball.setAwake(true);
  }

  public setFlippersPressed(leftPressed: boolean, rightPressed: boolean): void {
    // Left flipper: angle decreases when swinging up (-0.55), increases at rest (+0.47)
    this.flipperJoints[0].setMotorSpeed(leftPressed ? -31.5 : 16);
    // Right flipper: angle increases when swinging up (+0.55), decreases at rest (-0.47)
    this.flipperJoints[1].setMotorSpeed(rightPressed ? 31.5 : -16);
  }

  private setupContacts(): void {
    this.world.on('begin-contact', (contact: Contact) => {
      const dataA = contact.getFixtureA().getUserData() as FixtureUserData | null;
      const dataB = contact.getFixtureB().getUserData() as FixtureUserData | null;
      if (!dataA || !dataB) return;

      const ballData = dataA.kind === 'ball' ? dataA : dataB.kind === 'ball' ? dataB : null;
      const otherData = dataA.kind === 'ball' ? dataB : dataB.kind === 'ball' ? dataA : null;
      if (!ballData || !otherData) return;

      if (otherData.kind === 'bumper' && otherData.id !== undefined) {
        const last = this.bumperLastHit.get(otherData.id) ?? -1000;
        if (this.elapsedMs - last < BUMPER_COOLDOWN_MS) return;
        this.bumperLastHit.set(otherData.id, this.elapsedMs);

        const entry = this.bumperBodies.get(otherData.id);
        if (!entry) return;
        const bp = this.ball.getPosition();
        let nx = bp.x - entry.body.getPosition().x;
        let ny = bp.y - entry.body.getPosition().y;
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;

        this.queuedKicks.push({ nx, ny, speedPx: BUMPER_KICK_PX });
        this.pendingBumperHits.push({
          bumperId: otherData.id,
          x: entry.def.x,
          y: entry.def.y,
          nx,
          ny,
        });
      } else if (otherData.kind === 'boost' && otherData.id !== undefined) {
        if (this.ballSuspended) return;
        const last = this.bumperLastHit.get(otherData.id) ?? -10000;
        if (this.elapsedMs - last < BOOST_COOLDOWN_MS) return;
        this.bumperLastHit.set(otherData.id, this.elapsedMs);
        const entry = this.bumperBodies.get(otherData.id);
        if (!entry) return;
        const angle = entry.def.angle ?? getBoostAimAngle(entry.def.x, entry.def.y);
        this.queuedBoosts.push({
          vxPx: Math.cos(angle) * BOOST_SPEED_PX,
          vyPx: Math.sin(angle) * BOOST_SPEED_PX,
        });
        this.pendingBoostHits.push({
          bumperId: otherData.id,
          x: entry.def.x,
          y: entry.def.y,
          angle,
        });
      } else if (otherData.kind === 'podEntry') {
        if (this.ballSuspended || !this.gateClosed) return;
        if (this.elapsedMs - this.podEntryLastHit < POD_ENTRY_COOLDOWN_MS) return;
        this.podEntryLastHit = this.elapsedMs;
        this.pendingPodEntryHits.push({
          x: MINI_POD.entry.x,
          y: MINI_POD.entry.y,
        });
      } else if (otherData.kind === 'warp' && otherData.id !== undefined) {
        if (this.ballSuspended || !this.gateClosed) return;
        const entry = this.bumperBodies.get(otherData.id);
        if (!entry || entry.def.pairId === undefined) return;
        const pairId = entry.def.pairId;
        const last = this.warpPairLastHit.get(pairId) ?? -10000;
        if (this.elapsedMs - last < TELEPORT_COOLDOWN_MS) return;

        // Locate linked partner pad in the same teleporter pair
        let partner: { def: BumperDef } | undefined;
        for (const [id, candidate] of this.bumperBodies.entries()) {
          if (id !== otherData.id && candidate.def.type === 't' && candidate.def.pairId === pairId) {
            partner = candidate;
            break;
          }
        }
        if (!partner) return;

        this.warpPairLastHit.set(pairId, this.elapsedMs);
        const v = this.ball.getLinearVelocity();
        let vx = m2px(v.x);
        let vy = m2px(v.y);
        let spd = Math.hypot(vx, vy);
        if (spd < 520) {
          const ang = spd > 10 ? Math.atan2(vy, vx) : -Math.PI / 2;
          vx = Math.cos(ang) * 520;
          vy = Math.sin(ang) * 520;
          spd = 520;
        }
        // Keep teleport exits fun & readable: prevent shooting straight down if exiting low on the deck
        if (partner.def.y > 390 && vy > spd * 0.45) {
          vy = -Math.abs(vy) * 0.72;
        }
        const dirLen = Math.hypot(vx, vy) || 1;
        this.queuedTeleport = {
          x: partner.def.x + (vx / dirLen) * (partner.def.radius + 6),
          y: partner.def.y + (vy / dirLen) * (partner.def.radius + 6),
          vxPx: vx,
          vyPx: vy,
        };
        this.pendingWarpHits.push({
          fromId: entry.def.id,
          toId: partner.def.id,
          fromX: entry.def.x,
          fromY: entry.def.y,
          toX: partner.def.x,
          toY: partner.def.y,
          pairId,
        });
      } else if (otherData.kind === 'slingshot' && otherData.side !== undefined) {
        const side = otherData.side;
        if (this.elapsedMs - this.slingshotLastHit[side] < SLINGSHOT_COOLDOWN_MS) return;
        this.slingshotLastHit[side] = this.elapsedMs;
        const n = this.slingshotNormals[side];
        const bp = this.ball.getPosition();
        this.queuedKicks.push({ nx: n.x, ny: n.y, speedPx: SLINGSHOT_KICK_PX });
        this.pendingSlingshotHits.push({
          side,
          x: m2px(bp.x),
          y: m2px(bp.y),
          nx: n.x,
          ny: n.y,
        });
      } else if (otherData.kind === 'wall' || otherData.kind === 'gate') {
        const v = this.ball.getLinearVelocity();
        const speed = m2px(Math.hypot(v.x, v.y));
        if (speed > 210) {
          const p = this.ball.getPosition();
          this.pendingWallHits.push({
            x: m2px(p.x),
            y: m2px(p.y),
            intensity: Math.min(1, speed / 1400),
          });
        }
      } else if (otherData.kind === 'flipper' && otherData.side !== undefined) {
        const v = this.ball.getLinearVelocity();
        const speed = m2px(Math.hypot(v.x, v.y));
        const p = this.ball.getPosition();
        this.pendingFlipperHits.push({
          side: otherData.side,
          x: m2px(p.x),
          y: m2px(p.y),
          intensity: Math.min(1, Math.max(0.25, speed / 1100)),
        });
      }
    });
  }

  public step(rawDt: number): PhysicsEvents {
    if (this.ballSuspended) {
      return {
        bumperHits: [],
        boostHits: [],
        warpHits: [],
        podEntryHits: [],
        slingshotHits: [],
        wallHits: [],
        flipperHits: [],
        gateClosed: this.gateClosed,
      };
    }

    const dt = Math.min(rawDt, 0.05);
    this.accumulator += dt;
    let gateJustClosed = false;

    while (this.accumulator >= FIXED_DT) {
      this.world.step(FIXED_DT, 10, 4);
      this.elapsedMs += FIXED_DT * 1000;
      this.accumulator -= FIXED_DT;

      if (this.queuedTeleport) {
        const tp = this.queuedTeleport;
        this.queuedTeleport = null;
        this.ball.setPosition(new Vec2(px2m(tp.x), px2m(tp.y)));
        this.ball.setLinearVelocity(new Vec2(px2m(tp.vxPx), px2m(tp.vyPx)));
        this.ball.setAngularVelocity(0);
        this.ball.setAwake(true);
      }

      // Apply queued electromagnetic pop-bumper & slingshot impulses safely outside step()
      if (this.queuedKicks.length > 0) {
        const v = this.ball.getLinearVelocity();
        let vx = v.x;
        let vy = v.y;
        for (const k of this.queuedKicks) {
          vx += k.nx * px2m(k.speedPx);
          vy += k.ny * px2m(k.speedPx);
        }
        this.ball.setLinearVelocity(new Vec2(vx, vy));
        this.queuedKicks.length = 0;
      }

      if (this.queuedBoosts.length > 0) {
        const b = this.queuedBoosts[this.queuedBoosts.length - 1];
        this.ball.setLinearVelocity(new Vec2(px2m(b.vxPx), px2m(b.vyPx)));
        this.queuedBoosts.length = 0;
      }

      // Clamp maximum velocity so trajectories remain crisp and readable
      const vel = this.ball.getLinearVelocity();
      const speedPx = m2px(Math.hypot(vel.x, vel.y));
      if (speedPx > MAX_SPEED_PX) {
        const scale = MAX_SPEED_PX / speedPx;
        this.ball.setLinearVelocity(new Vec2(vel.x * scale, vel.y * scale));
      }

      // Auto-close radial slider gate once the ball exits the curved wrapping shooter lane
      if (!this.gateClosed) {
        const bp = this.ball.getPosition();
        const bx = m2px(bp.x);
        const by = m2px(bp.y);
        const distFromCenter = archDistance(bx, by);
        const clearedExitLeft = bx < SLIDER_GATE.x2 - 14 && by < 140;
        const droppedIntoDeck = distFromCenter < SHOOTER_INNER_RADIUS - 14 && by < 250;
        if (clearedExitLeft || droppedIntoDeck) {
          this.gateClosed = true;
          this.gateBody.setActive(true);
          gateJustClosed = true;
        }
      }
    }

    const events: PhysicsEvents = {
      bumperHits: this.pendingBumperHits.splice(0),
      boostHits: this.pendingBoostHits.splice(0),
      warpHits: this.pendingWarpHits.splice(0),
      podEntryHits: this.pendingPodEntryHits.splice(0),
      slingshotHits: this.pendingSlingshotHits.splice(0),
      wallHits: this.pendingWallHits.splice(0),
      flipperHits: this.pendingFlipperHits.splice(0),
      gateClosed: gateJustClosed,
    };

    return events;
  }

  public destroy(): void {
    // Cleanup references
    this.bumperBodies.clear();
    this.bumperLastHit.clear();
    this.warpPairLastHit.clear();
  }
}
