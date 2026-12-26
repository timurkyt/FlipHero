# FlipHero • Lucky Break

## Stage 1 Alpha 0.1

This branch opens the playable Lucky Break combat prototype. The original modular prototype is available at `/?classic`. The current branch explores a fixed table with player health, incoming enemies and an off-table opponent. The older design documents and the original README below describe the previous direction.

### Play

Use Node.js 24 and run the following from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To play offline, run `npm run build` then `node scripts/portable.mjs` and open `dist/FlipHero-Stage-1-Alpha-0.1.html` in your browser. The portable copy contains the artwork, fonts and game code. Run `npm test` for the simulations and `npm run lint` for type checks.

| Action | Key or pointer |
| --- | --- |
| Launch, resume, replay after a run | Enter or click the table |
| Left and right flippers | Left and right arrows, Z and M, or press either side of the table |
| Nudge left, up, right | A, W, D |
| Magnet Pulse, Clone Ball | Space, Shift or click either ability ticket |
| Choose a reward | 1, 2, 3 or click an offer |
| Inspect a passive | Hover over a module ticket |
| Pause | P or Esc |
| Toggle sound or fullscreen | S or F |

### How to beat The House

* Hit invaders with the ball before they reach the bottom. Jacks march straight, Dice Imps zigzag and Chip Thieves sweep across the felt. A purple halo and twin chevrons signal double health.
* Keep the last ball in play. The striped gate protects the drain for 20 seconds per launch. Losing the last ball costs 10 HP and serves another ball. The gate cannot block enemies.
* Shoot into a suit to emerge from the opposite scoop. Collect all four LUCK lanes for healing. Bumper hits trigger the Tesla Coil and Split Core at three and ten hits respectively.
* Pick an upgrade after each of eight waves. During the boss encounter, each knockout deals 42 damage to The House, doubled for elites. Suit shots deal 35. The House calls tougher groups as its health falls. You win at zero boss HP.

### What's in this prototype

The five passive tickets and two active abilities are pre-equipped. Upgrade offers rotate between waves. Only the local high score and mute setting persist. This branch does not include subsequent stages, a shop, loadout selection or a permanent progression system.

The scene lives in `src/lucky/LuckyBreak.tsx`. Planck geometry and fixed-step contact processing live in `table.ts`, encounter state in `run.ts`, and stage tuning and enemy patterns in `rules.ts`. The canvas renderer in `art.ts` draws live physics objects, sprite animation at six frames per second, hit flashes and floating damage. The three PNGs in `public/lucky` are runtime texture sources from the Stage 1 design drafts. The cabinet supplies the graphic panels only. Game state drives the moving parts and counters.

See `tests/lucky.test.ts` for physics and combat checks. An automated run verifies the loop can be cleared with repeated flipper input. Human difficulty and responsiveness are still to be playtested.

---

## Earlier prototype documentation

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