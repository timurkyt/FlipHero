# Flip Hero

A neon arcade pinball roguelike. Launch, chain combos, drain rival HP, and draft run upgrades — every run starts from zero.

## Stack

- **TypeScript** + **Phaser 3** — game scene and physics rendering
- **Planck.js** — rigid-body pinball physics
- **Vite** + **React** — dev tooling and HUD shell
- **Tailwind CSS** — HUD styling
- **Vitest** — unit tests for game logic

## Run locally

**Prerequisites:** Node.js 18+

```bash
npm install
npm run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build to `dist/` |
| `npm run test` | Run the unit test suite |

## Design

See [DESIGN.md](DESIGN.md) for the full game design: run structure, scoring formulas, data schemas, and milestones.

## Roadmap

- Electron packaging for desktop
- Steamworks integration via Greenworks