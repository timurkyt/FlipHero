// Planck.js world setup: table constants, static walls, flippers, ball.

import { World, Vec2, Box, Circle, Polygon, Body, RevoluteJoint } from 'planck-js';

export const TABLE = { width: 600, height: 900 } as const;
export const GRAVITY = -25;

export function createWorld(): World {
  return new World({ gravity: new Vec2(0, GRAVITY) });
}

export interface WallRect { cx: number; cy: number; hx: number; hy: number; }

/** Static box wall. (cx, cy) is the center in table coords (y-up). */
export function addWall(world: World, cx: number, cy: number, hx: number, hy: number): WallRect {
  const body = world.createBody({ type: 'static', position: new Vec2(cx, cy) });
  body.createFixture(new Box(hx, hy), { friction: 0.1, restitution: 0.3 });
  return { cx, cy, hx, hy };
}

export function addBall(world: World, x: number, y: number): Body {
  const body = world.createBody({ type: 'dynamic', position: new Vec2(x, y), bullet: true });
  body.setLinearDamping(0.05);
  body.createFixture(new Circle(11), { friction: 0.02, restitution: 0.55, density: 1 });
  return body;
}

/**
 * Flipper: dynamic paddle pinned to a pivot by a revolute joint.
 * side = 1 for the left flipper (rests tip-down toward the drain gap, flips CCW),
 * side = -1 for the right flipper (mirrored).
 */
export class Flipper {
  readonly body: Body;
  private readonly restAngle: number;
  private readonly activeAngle: number;

  constructor(world: World, pivotX: number, pivotY: number, side: 1 | -1, length = 115, thickness = 18) {
    // Left flipper rests at -0.6 rad (tip down toward the drain gap); active at +0.5.
    // Right flipper mirrors around PI.
    this.restAngle = side === 1 ? -0.6 : Math.PI + 0.6;
    this.activeAngle = side === 1 ? 0.5 : Math.PI - 0.5;

    const pin = world.createBody({ type: 'static', position: new Vec2(pivotX, pivotY) });
    this.body = world.createBody({ type: 'dynamic', position: new Vec2(pivotX, pivotY), gravityScale: 0, bullet: true });

    // Rectangle from the pivot outward along local +x, so the body origin IS the pivot.
    const ht = thickness / 2;
    const verts = [
      new Vec2(0, -ht),
      new Vec2(length, -ht),
      new Vec2(length, ht),
      new Vec2(0, ht),
    ];
    this.body.createFixture(new Polygon(verts), { friction: 0.1, restitution: 0.4 });

    world.createJoint(
      new RevoluteJoint({
        bodyA: pin,
        bodyB: this.body,
        localAnchorA: new Vec2(0, 0),
        localAnchorB: new Vec2(0, 0),
        referenceAngle: 0,
      })
    );
  }

  /** Drive toward rest or active angle. `up` = flipper key held. `dt` = fixed physics step. */
  update(up: boolean, dt: number = 1 / 60): void {
    const target = up ? this.activeAngle : this.restAngle;
    const angle = this.body.getAngle();
    const diff = target - angle;
    const speed = 30; // rad/s, max angular velocity
    const eps = 0.02;
    if (Math.abs(diff) <= eps) {
      this.body.setAngularVelocity(0);
      if (angle !== target) this.body.setTransform(this.body.getPosition(), target);
      return;
    }
    const dir = diff > 0 ? 1 : -1;
    // Clamp so the next step (omega * dt) lands within eps instead of overshooting;
    // otherwise a constant omega oscillates around the target forever.
    const maxOmega = Math.abs(diff) / dt;
    this.body.setAngularVelocity(dir * Math.min(speed, maxOmega));
  }
}