// Milestone 1: physics table — walls, 2 flippers, 1 ball, drain -> ball counter -> run over.

import Phaser from 'phaser';
import { Vec2 } from 'planck-js';
import { createWorld, addWall, addBall, Flipper, TABLE, WallRect } from '../core/physics';
import { createRunState, registerDrain, RunState } from '../core/state';

const FIXED_DT = 1 / 60;
const BALL_RADIUS = 11;
const FLIPPER_LENGTH = 115;
const FLIPPER_HALF_THICKNESS = 9;

export class TableScene extends Phaser.Scene {
  private world = createWorld();
  private state: RunState = createRunState();
  private ball = addBall(this.world, TABLE.width / 2, TABLE.height - 100);
  private walls: WallRect[] = [];
  private leftFlipper!: Flipper;
  private rightFlipper!: Flipper;
  private keyLeft!: Phaser.Input.Keyboard.Key;
  private keyRight!: Phaser.Input.Keyboard.Key;
  private graphics!: Phaser.GameObjects.Graphics;
  private hudText!: Phaser.GameObjects.Text;
  private accumulator = 0;

  constructor() {
    super('Table');
  }

  create(): void {
    this.state = createRunState();
    this.accumulator = 0;

    // Walls: left, right, top. Bottom is open = drain.
    this.walls.push(addWall(this.world, -10, TABLE.height / 2, 10, TABLE.height / 2));
    this.walls.push(addWall(this.world, TABLE.width + 10, TABLE.height / 2, 10, TABLE.height / 2));
    this.walls.push(addWall(this.world, TABLE.width / 2, TABLE.height + 10, TABLE.width / 2, 10));

    // Flippers: pivots leave a center gap the ball can drain through.
    this.leftFlipper = new Flipper(this.world, 180, 120, 1, FLIPPER_LENGTH, FLIPPER_HALF_THICKNESS * 2);
    this.rightFlipper = new Flipper(this.world, TABLE.width - 180, 120, -1, FLIPPER_LENGTH, FLIPPER_HALF_THICKNESS * 2);

    this.keyLeft = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.keyRight = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);

    this.graphics = this.add.graphics();
    this.hudText = this.add
      .text(12, 8, '', { fontFamily: 'monospace', fontSize: '18px', color: '#e0e0ff' })
      .setOrigin(0, 0);

    this.events.on('update', this.step, this);
  }

  private step(_time: number, deltaMs: number): void {
    this.accumulator += Math.min(deltaMs / 1000, 0.1);
    while (this.accumulator >= FIXED_DT) {
      this.world.step(FIXED_DT, 8, 3);
      this.leftFlipper.update(this.keyLeft.isDown);
      this.rightFlipper.update(this.keyRight.isDown);
      this.accumulator -= FIXED_DT;
    }

    const pos = this.ball.getPosition();
    if (pos.y < 10) {
      const result = registerDrain(this.state);
      if (result === 'runOver') {
        this.scene.start('GameOver', { score: this.state.score, stage: this.state.stage });
        return;
      }
      this.respawnBall();
    }

    this.draw();
  }

  private respawnBall(): void {
    this.ball.setTransform(new Vec2(TABLE.width / 2, TABLE.height - 100), 0);
    this.ball.setLinearDamping(0.05);
    this.ball.setLinearVelocity(new Vec2(Phaser.Math.FloatBetween(-3, 3), -5));
    this.ball.setAngularVelocity(0);
  }

  private draw(): void {
    const g = this.graphics;
    g.clear();

    // Static walls (axis-aligned rectangles in screen space).
    g.fillStyle(0x222233, 1);
    for (const w of this.walls) {
      g.fillRect(w.cx - w.hx, this.toScreenY(w.cy + w.hy), w.hx * 2, w.hy * 2);
    }

    // Flippers.
    g.fillStyle(0x44ffcc, 1);
    this.drawFlipper(g, this.leftFlipper);
    this.drawFlipper(g, this.rightFlipper);

    // Ball.
    const pos = this.ball.getPosition();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(pos.x, this.toScreenY(pos.y), BALL_RADIUS);

    // HUD: stage, ball pips, score.
    const pips = '●'.repeat(Math.max(0, this.state.ballsLeft)) + '○'.repeat(Math.max(0, 3 - this.state.ballsLeft));
    this.hudText.setText(`STAGE ${this.state.stage}   BALLS ${pips}   SCORE ${this.state.score}`);
  }

  private drawFlipper(g: Phaser.GameObjects.Graphics, flipper: Flipper): void {
    const body = flipper.body;
    const pos = body.getPosition();
    const angle = body.getAngle();
    const len = FLIPPER_LENGTH;
    const ht = FLIPPER_HALF_THICKNESS;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const corners = [
      [0, -ht],
      [len, -ht],
      [len, ht],
      [0, ht],
    ].map(([x, y]) => new Phaser.Math.Vector2(pos.x + x * cos - y * sin, this.toScreenY(pos.y + x * sin + y * cos)));
    g.fillPoints(corners, true);
  }

  private toScreenY(worldY: number): number {
    return TABLE.height - worldY;
  }
}