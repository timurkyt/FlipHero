# Flip Hero — DESIGN.md

Endless pinball roguelike. No meta-progression: every run starts from zero; only the best score persists. Stack: TypeScript, Phaser 3, Planck.js, Vite, later Electron + Steamworks.

## 1. Screen inventory

**Left column**
- Run status: `STAGE n`, act label (theme changes per act), `BALLS` (pips; base 3 per stage, cap 5), `MATCH: <opponent name>`.
- Score: `SCORE`, `BASE × MULT` (one multiplier channel — DECIDED), `BEST COMBO`.
- Perks & relics: icon slots for owned perks (star, clover, gem in mockup).
- Module bench: icon + name + count rows; `PLACEMENT MODE` button.

**Center table**
- Combo bar (top), playfield (section 2), floating text (`+10 MULT`, `CRIT! +50 x2`, `+BOUNCY (6.2s)`).

**Right column**
- Active buffs: name, magnitude, timer bar.
- Arcade opponent: portrait, name, HP bar, special ability text.
- Heatmap & telemetry: table synergies counts, hit log, minimap.

## 2. Table objects

- **MULT bumpers** (red/purple/gold "+5/+10 MULT"): hit adds +5/+10 to the multiplier.
- **Bouncer module** (cyan round bumpers): placed module, high-restitution bumper. (ASSUMPTION: mockup cyan bumpers are placed Bouncers)
- **Spiked blocks** (green cubes): static hazard; resets combo on hit, no score. (DECIDED)
- **Clock blocks** (purple): emit the Slowdown Field buff on contact. (ASSUMPTION)
- **Flippers**: 2 player-controlled at bottom; mid-table pair are slingshots (no score). (DECIDED)
- **Coin targets** (gold X column, right rail): award 1 coin each (shop currency). (DECIDED)
- **Placement slots** (dashed squares): sockets for bench modules; snap/move only in Placement Mode.
- **Rails/guides**: shape ball flow; rainbow rail is decorative in MVP. (DECIDED)
- **Gem pickup** (purple, left rail): bonus score. (DECIDED)
- **Ball**: 1 per stage in MVP; pips = balls remaining. Mockup multiball is post-MVP. (DECIDED)

## 3. Core systems and formulas

- **Score**: gain = `baseValue(object) × mult`. Crit (chance p) doubles that hit's gain. Mockup hit log implies base values: bumper 200, mult block 100, flipper 60. (DECIDED: single multiplier channel; mockup's `MULT 1.8` and `COMBO x3.2` are the same value)
- **Multiplier**: starts 1.0; MULT bumpers add to it; resets to 1.0 on ball drain. (DECIDED: no timer decay)
- **Combo**: consecutive hits since last drain; best combo tracked per run. (DECIDED)
- **Score → opponent HP**: 1 HP lost per 100 score dealt. Opponent HP 0 → stage cleared.
- **Opponent pressure**: opponent heals 1 HP/s after a stage grace period (30s); every opponent ability must be a net threat (e.g., speed-up raises drain risk).
- **Balls**: 3 per stage, replenished to 3 at each stage start; shop sells +1 ball (cap 5). All 3 lost within a stage → run ends.
- **Target run length**: median run ends stage 10–14, top runs 25+; the scaling table and shop prices are tuned to this via the balance simulator (milestone 8).
- **Buffs**: timed modifiers on ball/table (section 4).
- **Shop**: between stages, 3 offers (module, perk, or ball refill) bought with coins; 1 reroll per shop. MVP prices: module 4, perk 6, ball refill 8 (×1.5 per purchase), reroll 2 — all tunable via `ShopTable`.
- **Placement Mode**: between stages only (after shop); pauses the ball; modules snap to slots and move only here. Slots carry an allowed-module tag (`bumper`, `block`, `rail`).
- **Table layouts**: 3–5 hand-authored layouts as JSON (slot positions + object placement), cycled per act; layouts differ by slot tags and object mix.
- **Opponent abilities**: exactly one per opponent, implemented as a table or ball modifier.
- **Stage schedule**: data table mapping stage→enemy (MVP: 1–4 Neon Challenger, 5 Neon Champion, 6–9 Grid Warden, 10 Neon Champion buffed).
- **Persistence**: current run (resumable) + best score and best combo. Saved only at stage transitions (no mid-stage save; prevents shop save-scumming). Files: `run.json`, `best.json` in `%APPDATA%/flip-hero/` (Electron) or localStorage (dev), behind a `SaveStore` interface.

## 4. Data schemas

```ts
type EffectType = 'mult_add' | 'add_score' | 'slow' | 'bounce' | 'coin' | 'crit_chance';
interface Effect { type: EffectType; value: number }

interface Module { id: string; name: string; icon: string; baseValue: number; effect: Effect }
// { id:'bouncer', name:'Bouncer', icon:'star', baseValue:200, effect:{type:'bounce', value:1.5} }
// { id:'mult_block', name:'Mult Block', icon:'orb', baseValue:100, effect:{type:'mult_add', value:5} }

interface Perk { id: string; name: string; icon: string; effect: Effect }
// { id:'lucky_star', name:'Lucky Star', icon:'star', effect:{type:'crit_chance', value:0.1} }
// { id:'clover', name:'Clover', icon:'clover', effect:{type:'coin', value:1} }

interface Buff { id: string; name: string; magnitude: number; duration: number; remaining: number }
// { id:'bouncy_ball', name:'Bouncy Ball +50%', magnitude:1.5, duration:10, remaining:6.3 }
// { id:'slowdown_field', name:'Slowdown Field', magnitude:0.5, duration:10, remaining:8.1 }

type ModifierKind = 'ball_speed_rally' | 'bumper_pulse' | 'gravity_well';
interface Enemy { id: string; name: string; portrait: string; maxHp: number; ability: { kind: ModifierKind; params: Record<string, number> } }
// { id:'neon_challenger', name:'NEON CHALLENGER', portrait:'challenger', maxHp:100, ability:{kind:'ball_speed_rally', params:{rallyThreshold:8, speedMult:1.2}} }
// { id:'grid_warden', name:'GRID WARDEN', portrait:'warden', maxHp:305, ability:{kind:'bumper_pulse', params:{period:5, pulseMult:2}} } // maxHp from formula at stage 6

interface ScalingTable {
  baseHp: number; hpGrowth: number; bossStageEvery: number; bossHpMult: number;
  actEvery: number; actAbilityGrowth: number;
  ballsPerStage: number; scorePerHp: number; shopSize: number; rerollsPerShop: number;
}
// MVP: { baseHp:100, hpGrowth:1.25, bossStageEvery:5, bossHpMult:2, actEvery:5, actAbilityGrowth:0.5,
//        ballsPerStage:3, scorePerHp:100, shopSize:3, rerollsPerShop:1 }

interface ShopTable { modulePrice: number; perkPrice: number; ballPrice: number; ballPriceGrowth: number; rerollPrice: number; ballCap: number }
// MVP: { modulePrice:4, perkPrice:6, ballPrice:8, ballPriceGrowth:1.5, rerollPrice:2, ballCap:5 }

interface RunState {
  seed: number; stage: number; act: number; ballsLeft: number;
  score: number; bestCombo: number; mult: number; coins: number;
  bench: Record<string, number>; perks: string[]; buffs: Buff[];
  opponent: Enemy; opponentHp: number;
}
```

**Scaling formulas**
- `maxHp(stage) = round(baseHp × hpGrowth^(stage−1) × (stage % bossStageEvery === 0 ? bossHpMult : 1))`
- `abilityStrength(stage) = 1 + actAbilityGrowth × floor((stage−1) / actEvery)` — scales opponent ability params per act.
- **Tunables**: every ScalingTable and ShopTable field, plus per-object `baseValue`, crit chance `p`, buff magnitudes/durations, coin values, slot layout, grace period.

## 5. Run loop

1. New run: seed generated; stage 1, 3 balls, score 0, empty bench, no perks.
2. Play stage: hits score → opponent HP drops 1 HP per 100 score; ball drain loses a ball and resets mult/combo.
3. Opponent HP 0 → stage cleared → save → shop (3 offers, 1 reroll) → balls replenish to 3 → next stage.
4. All balls lost within a stage → run ends → best score + best combo saved; everything else resets.
5. Boss every `bossStageEvery` stages (×2 HP, stronger ability). Acts every `actEvery` stages (MVP: 5) change theme + enemy pool only.

## 6. Resolved inconsistencies (DECIDED)

- Duplicate "+5 MULT" bumper colors: color is cosmetic; value comes from data.
- Icon reuse (star = perk and module): icons are decorative keys into data tables, not identity.
- `MULT 1.8` vs `COMBO x3.2`: merged into one multiplier channel.
- Ball pips (2) vs many balls on table: MVP has 1 ball; multiball is post-MVP.
- Telemetry counts (Bumpers 3, Flippers 3) vs table: telemetry counts placed modules only.
- Hit log values: per-object base values now defined (section 3).
- Mockup ability "ball speed increases during long rallies" could help the player; redefined as a net threat (section 3).

## 7. MVP scope

- Stages 1–10 (bosses at 5 and 10), two acts (act boundary at stage 6).
- Modules (4): Bouncer, Slowdown Block, Mult Block, Steel Block.
- Perks (3): Lucky Star, Clover, Gem.
- Buffs (2): Bouncy Ball, Slowdown Field.
- Opponents (2) + boss (1): Neon Challenger, Grid Warden, boss = Neon Champion (Challenger variant, ×2 HP, stronger rally ability).

## 8. Milestones (each testable in <1 day)

1. **Physics table**: walls, 2 flippers, 1 ball, drain → ball counter decrements. *Test: run game; ball drains 3× → run-over screen.*
2. **Scoring core**: `base × mult`, hit log, left HUD bound to RunState. *Test: unit test — bumper hit at mult 1.8 adds 360.*
3. **MULT bumpers + combo + crit**: bumpers raise mult; drain resets; crit chance doubles gain. *Test: unit test on mult/combo state machine.*
4. **Module placement**: bench inventory, Placement Mode pauses ball, snap to dashed slots. *Test: place Bouncer; verify restitution change in play.*
5. **Buff system**: Bouncy Ball + Slowdown Field with timer bars. *Test: unit test — buff expires after duration; ball speed returns to base.*
6. **Opponent + stage flow**: HP bar, 1 HP/100 score, boss at 5, stage clear → next. *Test: scripted play clears stage 5.*
7. **Shop + persistence**: 3 offers, coins, 1 reroll; save/resume run + best score. *Test: quit mid-run, relaunch, resume identical state.*
8. **Headless balance simulator**: seeded bot plays N runs, reports mean/median stage reached (target median 10–14), HP curve, win rate. *Test: `npm run balance` prints stats; same seed is deterministic; median lands in target band.*