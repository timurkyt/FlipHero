import { SLINGSHOTS } from './types';

/** Abstract deep-space deck, painted at 1/4 size and scaled up with hard edges. */
export function paintBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const P = 4, cw = Math.ceil(w / P), ch = Math.ceil(h / P);
  const c = document.createElement('canvas');
  c.width = cw; c.height = ch;
  const g = c.getContext('2d')!;
  const rect = (x: number, y: number, rw: number, rh: number, col: string) => {
    g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), rw, rh);
  };
  const rnd = (i: number) => Math.abs(Math.sin(i * 91.7) * 43758.5) % 1;
  const poly = (col: string, pts: number[]) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.fill();
  };
  const disc = (cx: number, cy: number, r: number, col: string) => {
    for (let y = -r; y <= r; y++) {
      const s = Math.round(Math.sqrt(r * r - y * y));
      rect(cx - s, cy + y, s * 2, 1, col);
    }
  };

  rect(0, 0, cw, ch, '#111638');
  // Dithered nebula clouds
  [[88, 40, 30, '#3a1f45'], [26, 112, 34, '#1d2a63'], [92, 134, 26, '#2c1d52']].forEach(([cx, cy, r, col]) => {
    for (let y = -(r as number); y <= (r as number); y++)
      for (let x = -(r as number) + (y & 1); x <= (r as number); x += 2)
        if (Math.hypot(x, y) < (r as number)) rect((cx as number) + x, (cy as number) + y, 1, 1, col as string);
  });
  for (let i = 0; i < 90; i++) rect(rnd(i) * cw, rnd(i + 300) * ch, 1, 1, i % 6 ? '#4a5590' : '#c9d4ff');

  // Jagged energy veins spreading from the core
  const cx = 56, cy = 150;
  for (let v = 0; v < 11; v++) {
    let x = cx, y = cy, a = (v / 11) * Math.PI * 2;
    for (let s = 0; s < 46; s++) {
      a += (rnd(v * 50 + s) - 0.5) * 1.1;
      x += Math.cos(a) * 1.4; y += Math.sin(a) * 1.4;
      rect(x, y, 1, 1, s < 20 ? '#3d6fd0' : '#27418c');
    }
  }

  // Violet crest rising between the flippers
  poly('#3b2378', [30, 205, 38, 180, 44, 192, 48, 172, 53, 190, 56, 162, 59, 190, 64, 172, 68, 192, 74, 180, 82, 205]);
  poly('#6a3fa0', [42, 205, 48, 186, 52, 196, 56, 178, 60, 196, 64, 186, 70, 205]);

  // Crimson comet swoosh feeding the tunnel, and a pink one on the left
  poly('#6d2038', [98, 98, 86, 112, 90, 113, 78, 128, 87, 124, 84, 132, 97, 119, 104, 106]);
  for (let i = 0; i < 3; i++) poly('#3552c8', [95 - i * 5, 104 + i * 8, 99 - i * 5, 108 + i * 8, 91 - i * 5, 111 + i * 8]);
  poly('#6a2a6e', [22, 112, 38, 126, 34, 128, 42, 138, 28, 132, 30, 128]);

  // Ringed planet, rocket and direction arrows in the upper deck
  disc(28, 36, 8, '#4a2f86'); disc(26, 34, 3, '#6a4fb0'); rect(16, 37, 25, 1, '#3d6fd0');
  poly('#6f7fb8', [62, 72, 70, 92, 63, 87, 55, 94]);
  rect(60, 92, 2, 6, '#2de3e8'); rect(65, 91, 2, 4, '#7df3ff');
  [[18, 90], [92, 72], [20, 158], [90, 162]].forEach(([x, y]) => poly('#4a3a8c', [x, y, x + 4, y + 7, x - 4, y + 7]));

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, 0, 0, cw * P, ch * P);
  ctx.restore();
}

/** Kicker wedges in the cabinet colours, drawn cell by cell so their edges stay pixelated. */
export function paintSlingshots(ctx: CanvasRenderingContext2D): void {
  const P = 3;
  for (const { pts } of SLINGSHOTS) {
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    for (let y = Math.min(...ys) - 12; y < Math.max(...ys) + 12; y += P)
      for (let x = Math.min(...xs) - 12; x < Math.max(...xs) + 12; x += P) {
        let inside = 0, edge = Infinity, face = Infinity;
        pts.forEach((a, i) => {
          const b = pts[(i + 1) % 3];
          const dx = b.x - a.x, dy = b.y - a.y;
          inside += Math.sign(dx * (y - a.y) - dy * (x - a.x));
          const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
          const d = Math.hypot(x - a.x - dx * t, y - a.y - dy * t);
          edge = Math.min(edge, d);
          if (i === 0) face = d;
        });
        const within = Math.abs(inside) === 3;
        if (!within && edge > 9) continue;
        const cx = (xs[0] + xs[1] + xs[2]) / 3, cy = (ys[0] + ys[1] + ys[2]) / 3;
        const bolt = Math.abs(x - cx + (y > cy ? 4 : -4) + (y - cy) * 0.35) < 3 && Math.abs(y - cy) < 15;
        ctx.fillStyle = !within && edge > 6 ? '#0b0a1c'
          : face < 4 ? '#ff8fbd'
          : face < 11 ? '#c2477e'
          : !within || edge < 3 ? '#8a5ad0'
          : bolt ? '#2de3e8'
          : x + y < cx + cy ? '#4a2f86' : '#2b1a52';
        ctx.fillRect(x, y, P, P);
      }
    for (const p of pts) {
      ctx.fillStyle = '#0b0a1c'; ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
      ctx.fillStyle = '#ffe14d'; ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
    }
  }
}
