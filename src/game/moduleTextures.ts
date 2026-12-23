import type Phaser from 'phaser';

/** Table modules as 24x24 pixel art (scaled x4), all sharing the cabinet's purple housing. */
export function paintModuleTextures(textures: Phaser.Textures.TextureManager): void {
  const make = (key: string, shade: (d: number, x: number, y: number) => string | null) => {
    if (textures.exists(key)) return;
    const tex = textures.createCanvas(key, 96, 96)!;
    const ctx = tex.getContext();
    for (let py = 0; py < 24; py++)
      for (let px = 0; px < 24; px++) {
        const x = px - 11.5, y = py - 11.5;
        const col = shade(Math.hypot(x, y), x, y);
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(px * 4, py * 4, 4, 4);
      }
    tex.refresh();
  };
  // Domed bumper: studded housing, glowing collar, cap with its own emblem
  const bumper = (key: string, glow: string, cap: string, icon: (x: number, y: number) => boolean) =>
    make(key, (d, x, y) => {
      if (d > 12) return null;
      if (d > 11) return '#0b0a1c';
      if (d > 8.5) return Math.abs(Math.abs(x) - Math.abs(y)) < 1.5 ? '#ff8fbd' : y < 0 ? '#6a3fa0' : '#3b2378';
      if (d > 7.5) return '#0b0a1c';
      if (d > 6) return glow;
      if (icon(x, y)) return '#fff6d5';
      return x + y < -3 ? '#6a5ac0' : cap;
    });
  bumper('bumper-s', '#2de3e8', '#2b2a72', (x, y) => Math.abs(x) + Math.abs(y) < 3.5 || (Math.min(Math.abs(x), Math.abs(y)) < 1 && Math.max(Math.abs(x), Math.abs(y)) < 5));
  bumper('bumper-m', '#ffa23a', '#6d2038', (x, y) => Math.abs(Math.abs(x) - Math.abs(y)) < 1 && Math.abs(x) < 4);
  bumper('bumper-c', '#ffe14d', '#4a2378', (x, y) => Math.abs(x) + Math.abs(y) < 4.5 && Math.abs(x) + Math.abs(y) > 1.5);
  // Boost: see-through field the ball rolls over, chevrons pointing along +x
  make('bumper-b', (d, x, y) => {
    if (d > 12) return null;
    if (d > 11) return 'rgba(45,227,232,0.75)';
    const chevron = (((x + Math.abs(y)) % 6) + 6) % 6 < 2 && Math.abs(y) < 6 && Math.abs(x) < 8;
    return chevron ? 'rgba(200,255,255,0.8)' : 'rgba(45,227,232,0.16)';
  });
  // Teleporter: two-armed vortex
  make('bumper-t', (d, x, y) => {
    if (d > 12) return null;
    if (d > 11) return '#0b0a1c';
    if (d > 9) return '#c2477e';
    if (d < 2) return '#fff6d5';
    const arm = Math.sin(Math.atan2(y, x) * 2 + d * 0.9);
    return arm > 0.4 ? '#b98cff' : arm > -0.2 ? '#6a3fa0' : '#140f2e';
  });
}
