import type Phaser from 'phaser';
import { DIVIDERS, TUNNEL, tunnelPoint } from './features';

type G = Phaser.GameObjects.Graphics;
const PX = 3; // on-screen size of one art pixel

/** Fills every pixel cell for which `shade` returns a colour. */
function raster(g: G, x0: number, y0: number, x1: number, y1: number, shade: (x: number, y: number) => number | null, alpha = 1) {
  for (let y = Math.floor(y0 / PX) * PX; y < y1; y += PX)
    for (let x = Math.floor(x0 / PX) * PX; x < x1; x += PX) {
      const c = shade(x + PX / 2, y + PX / 2);
      if (c === null) continue;
      g.fillStyle(c, alpha);
      g.fillRect(x, y, PX, PX);
    }
}

/** Tapered bat matching the physics capsule: gold body, dark outline, neon rubber underneath. */
export function drawPixelFlipper(g: G, px: number, py: number, tx: number, ty: number, r0: number, r1: number, flash: boolean) {
  const dx = tx - px, dy = ty - py, len2 = dx * dx + dy * dy, pad = r0 + 2;
  raster(g, Math.min(px, tx) - pad, Math.min(py, ty) - pad, Math.max(px, tx) + pad, Math.max(py, ty) + pad, (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / len2));
    const ox = x - px - dx * t, oy = y - py - dy * t;
    const r = r0 + (r1 - r0) * t, d = Math.hypot(ox, oy);
    if (d > r + 1) return null;
    if (d > r - 2) return 0x0b0a1c;
    if (Math.hypot(x - px, y - py) < 4) return 0x2de3e8;
    if (oy > r * 0.25) return flash ? 0xffffff : 0xc2477e;
    if (oy < -r * 0.3) return 0xffe79a;
    return flash ? 0xffd35c : 0xe8a53a;
  });
}

/** Stone-and-neon bumper cell used inside the bonus chamber. */
export function drawPixelBumper(g: G, cx: number, cy: number, r: number, hit: boolean, alpha: number) {
  raster(g, cx - r, cy - r, cx + r, cy + r, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d > r) return null;
    if (d > r - 3) return 0x0b0a1c;
    if (d > r - 6) return hit ? 0xffffff : 0x2de3e8;
    return hit ? 0xffe14d : y < cy - 1 ? 0x7b6bd0 : 0x4a3a8c;
  }, alpha);
}

type Point = { x: number; y: number };
const dot = (g: G, p: Point, s: number, c: number, a = 1) => {
  g.fillStyle(c, a);
  g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
};

/** Glass tube between two chrome rails with a light running through it. */
export function drawTube(g: G, path: (t: number) => Point, time: number) {
  const STEPS = 90;
  const side = (t: number, off: number) => {
    const p = path(t), q = path(Math.min(1, t + 0.01)), o = path(Math.max(0, t - 0.01));
    const len = Math.hypot(q.x - o.x, q.y - o.y) || 1;
    return { x: p.x - ((q.y - o.y) / len) * off, y: p.y + ((q.x - o.x) / len) * off };
  };
  for (let i = 0; i <= STEPS; i += 3) dot(g, { x: path(i / STEPS).x - 6, y: path(i / STEPS).y + 7 }, 12, 0x000000, 0.14);
  for (let i = 0; i <= STEPS; i++) dot(g, path(i / STEPS), 12, 0x3d1f66, 0.6);
  for (let i = 0; i <= STEPS; i++) dot(g, path(i / STEPS), 4, 0x7b3fd0, 0.7);
  for (const off of [-7, 7]) {
    for (let i = 0; i <= STEPS; i++) dot(g, side(i / STEPS, off), 5, 0x0b0a1c);
    for (let i = 0; i <= STEPS; i++) dot(g, side(i / STEPS, off), 2, off < 0 ? 0xe8ecff : 0x8e9bd0);
  }
  for (let i = 0; i < 8; i++) dot(g, path((i / 8 + time * 0.7) % 1), 3, 0x7df3ff, 0.9);
}

/** Spinning ringed gate used at every tube end and on top of the chamber. */
export function drawPortal(g: G, p: Point, r: number, time: number) {
  const ring = (radius: number, c: number) => {
    g.fillStyle(c, 1);
    g.fillCircle(p.x, p.y, radius);
  };
  ring(r + 3, 0x0b0a1c);
  ring(r, 0x6a3fa0);
  ring(r - 4, 0x0b0a1c);
  ring(r - 6, 0x140f2e);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + time * 3;
    dot(g, { x: p.x + Math.cos(a) * (r - 2), y: p.y + Math.sin(a) * (r - 2) }, 4, i % 2 ? 0x2de3e8 : 0xff8fbd);
  }
  dot(g, p, 4, 0x7df3ff, 0.5 + 0.5 * Math.sin(time * 6));
}

/** The bonus chamber: a domed glass vault with a chrome rim, fed through a portal. */
export function drawChamber(g: G, x: number, y: number, w: number, h: number, mouth: Point & { r: number }, time: number, active: boolean) {
  const round = (i: number, c: number, a = 1) => {
    g.fillStyle(c, a);
    const top = Math.max(5, 20 - i), foot = Math.max(3, 9 - i);
    g.fillRoundedRect(x + i, y + i, w - 2 * i, h - 2 * i, { tl: top, tr: top, bl: foot, br: foot });
  };
  g.fillStyle(0x000000, 0.35);
  g.fillRoundedRect(x - 10, y + 8, w + 8, h + 4, 20);
  round(-7, 0x0b0a1c);
  round(-5, 0x8e9bd0);
  round(-3, 0xe8ecff);
  round(-1, active ? 0x2de3e8 : 0xc2477e);
  round(2, 0x0b0a1c);
  round(4, active ? 0x2a1a5c : 0x17112f);
  // Floor rings and a glass glint
  g.lineStyle(2, 0x3b2a78, 0.9);
  for (const r of [8, 15]) g.strokeCircle(x + w / 2, y + h / 2 + 4, r);
  g.lineStyle(3, 0xffffff, 0.18);
  g.lineBetween(x + 7, y + 18, x + 7, y + h - 16);
  // Glowing crystal cap on each shoulder
  for (const sx of [x - 3, x + w + 3]) {
    g.fillStyle(0x0b0a1c, 1);
    g.fillCircle(sx, y + 20, 5);
    g.fillStyle(active ? 0xffffff : 0x7df3ff, 0.6 + 0.4 * Math.sin(time * 4));
    g.fillCircle(sx, y + 20, 3);
  }
  for (let i = 0; i < 5; i++) {
    const lit = Math.floor(time * (active ? 14 : 4) - i) % 3 === 0;
    dot(g, { x: x + 9 + i * ((w - 18) / 4), y: y + h - 7 }, 3, lit ? 0x7df3ff : 0x3a2f66);
  }
  // Neck joining the entry portal to the dome
  g.fillStyle(0x0b0a1c, 1);
  g.fillRect(mouth.x - 8, mouth.y, 16, y - mouth.y);
  g.fillStyle(0x6a3fa0, 1);
  g.fillRect(mouth.x - 5, mouth.y, 10, y - mouth.y - 3);
  drawPortal(g, mouth, mouth.r + 1, time);
  const bob = Math.sin(time * 5) * 2;
  g.fillStyle(0x2de3e8, 1);
  g.fillTriangle(mouth.x - 7, mouth.y - mouth.r - 13 + bob, mouth.x + 7, mouth.y - mouth.r - 13 + bob, mouth.x, mouth.y - mouth.r - 5 + bob);
}

/** Ribbed red tube plus steel reflector walls. */
export function drawFeatures(g: G, time: number, carried: number | null) {
  const square = (p: { x: number; y: number }, s: number, c: number, a = 1) => {
    g.fillStyle(c, a);
    g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
  };
  drawTube(g, tunnelPoint, time);
  drawPortal(g, TUNNEL.mouth, 11, time);
  drawPortal(g, TUNNEL.exit, 9, time);
  for (let i = 0; i < 3; i++) {
    const y = TUNNEL.mouth.y + 24 + i * 8;
    g.fillStyle(0x2de3e8, (Math.floor(time * 6) + i) % 3 === 0 ? 1 : 0.3);
    g.fillTriangle(TUNNEL.mouth.x - 7, y + 6, TUNNEL.mouth.x + 7, y + 6, TUNNEL.mouth.x, y);
  }
  // Dividers built like the drain rails: dark bar, lit edge, red rubber edge, bolted ends
  for (const d of DIVIDERS) {
    const h = d.y2 - d.y1;
    const bar = (dx: number, w: number, c: number, a = 1) => {
      g.fillStyle(c, a);
      g.fillRect(d.x1 + dx, d.y1, w, h);
    };
    bar(0, 9, 0x000000, 0.3);
    bar(-5, 10, 0x0b0a1c);
    bar(-3, 6, 0x2b2158);
    bar(-3, 2, 0xe8ecff);
    bar(2, 2, 0xd62e3c);
    for (const y of [d.y1, d.y2]) {
      g.fillStyle(0x0b0a1c, 1);
      g.fillCircle(d.x1, y, 7);
      g.fillStyle(0xc9d3e8, 1);
      g.fillCircle(d.x1, y, 5);
      g.fillStyle(0xd62e3c, 1);
      g.fillCircle(d.x1, y, 2);
    }
  }
  if (carried !== null) {
    const p = tunnelPoint(carried);
    square(p, 14, 0xffb72b);
    square(p, 6, 0xfff59d);
  }
}

/** Coil spring, striker head and a ten-step power gauge in the shooter lane. */
export function drawPlunger(g: G, charge: number, release: number) {
  const box = (x: number, y: number, w: number, h: number, c: number) => {
    g.fillStyle(c, 1);
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  // release runs 1 -> 0: the head snaps past rest, then wobbles to a stop
  const wobble = Math.sin((1 - release) * Math.PI * 4) * release * 14;
  const top = 766 + charge * 22 - wobble;
  const gap = (806 - top - 10) / 5;
  for (let i = 0; i < 5; i++) {
    const y = top + 10 + i * gap;
    box(443, y, 21, 5, 0x0b0a1c);
    box(444, y + 1, 19, 3, charge > 0.85 ? 0xffe14d : 0xaab4d6);
  }
  box(450, top + 8, 7, 806 - top - 8, 0x5b3aa0);
  box(441, top - 4, 25, 13, 0x0b0a1c);
  box(443, top - 2, 21, 9, 0xc2477e);
  box(443, top - 2, 21, 3, 0xff8fbd);
  box(441, 806, 25, 8, 0x3b2378);

  if (charge <= 0.01) return;
  box(444, 606, 19, 124, 0x0b0a1c);
  for (let i = 0; i < 10; i++) {
    const lit = charge * 10 > i;
    const color = i < 4 ? 0x2de3e8 : i < 8 ? 0xffc44d : 0xff4252;
    box(447, 718 - i * 12, 13, 9, lit ? color : 0x2b2158);
  }
}

/** Permanent table bumper: orange dome in the same studded housing as the modules. */
export function drawOrangeBumper(g: G, cx: number, cy: number, r: number, hit: boolean) {
  const disc = (dx: number, dy: number, radius: number, c: number, a = 1) => {
    g.fillStyle(c, a);
    g.fillCircle(cx + dx, cy + dy, radius);
  };
  disc(3, 6, r, 0x000000, 0.35);
  disc(0, 0, r + 1, 0x0b0a1c);
  disc(0, 0, r - 1, 0x6a3fa0);
  for (let i = 0; i < 4; i++) disc(Math.cos((i * Math.PI) / 2) * (r - 3), Math.sin((i * Math.PI) / 2) * (r - 3), 2, 0xff8fbd);
  disc(0, 0, r - 5, 0x0b0a1c);
  disc(0, 0, r - 6, hit ? 0xffe14d : 0xf0761c);
  disc(-2, -2, r - 10, 0xffc44d);
  disc(-3, -3, 2, 0xfff6d5);
}
