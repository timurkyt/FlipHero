# Fliphero — Decision register and open questions

**Baseline:** 2026-12-23 | **Status:** Interview completed; owner review and explicit Go required before implementation.

## Reading this register
- **Confirmed:** The user chose the option or accepted the recommendation.
- **Initial target:** A confirmed direction includes a provisional number or suggested implementation detail; validate through later design and playtesting.
- **Illustrative:** Examples from the interview, not approved final content or mechanic parameters.
- **Open:** Requires a decision or investigation before applicable implementation.

The most recent web-game design interview supersedes earlier conflicting Godot-era planning. The original interview package predated repository inspection; see the later read-only review below. Broad approvals do not finalize every example, parameter or mockup.

## All 25 interview decisions

| ID | Interview topic | Confirmed direction / status | Specification |
| --- | --- | --- | --- |
| D01 | Core fantasy | Machine-building primary, with jackpot reward satisfaction, rival progression and mastery. Recommended 45/30/20/5 creative mix was not selected as literal weights; direction carried into the accepted design sequence. | GAME_DESIGN.md |
| D02 | Defeat opponents | D: score targets + unique opponent abilities | GAME_DESIGN.md |
| D03 | Customization | D: hybrid permanent infrastructure and grid-based build zones | GAME_DESIGN.md |
| D04 | Ball/life system | B: three balls per encounter, accumulated score, reset each encounter, bust ends run | GAME_DESIGN.md |
| D05 | Control | Recommended B plus rare active abilities: enhanced pinball with launch strength, cradling, nudges, precision and combos | GAME_DESIGN.md |
| D06 | World | A+B: underground arcade tournament with increasingly surreal opponents | GAME_DESIGN.md |
| D07 | Character style | B+D: chunky pixel-inspired neo-retro characters; clean modern presentation and expressive reactions | ART_DIRECTION.md |
| D08 | Enemy philosophy | Approved recommended challenge/risk/reward-first approach; rule-changing and limited disruption; telegraphed, counterable, distinctive, fair | GAME_DESIGN.md |
| D09 | Upgrade system | C: physical modules + passive perks + active abilities | GAME_DESIGN.md |
| D10 | Shop | C: adaptive shop with investment, soft build weighting, availability protection, reroll/freeze/sell/save and free rearrangement | GAME_DESIGN.md; BALANCING.md |
| D11 | Scoring | C: dynamic base × build × skill combo scoring | GAME_DESIGN.md; BALANCING.md |
| D12 | Run duration | D: 30–50 min with optional endless mode; initial 5 circuits × 4 encounters (3 rivals + boss) | GAME_DESIGN.md; ROADMAP.md |
| D13 | Permanent progression | B: horizontal unlocks, not permanent statistical advantages | GAME_DESIGN.md |
| D14 | Art style | D: hybrid neo-retro, pixel-inspired characters + clean geometric playfield | ART_DIRECTION.md |
| D15 | Colors | A+D: vintage/contemporary arcade, muted color and neutral background | ART_DIRECTION.md |
| D16 | Table geometry | D: structured modular zones, approximately 50–60% usable customization | GAME_DESIGN.md; ART_DIRECTION.md |
| D17 | UI density | C: adaptive three-column 16:9 interface; essential HUD, optional analytics | UI_UX.md |
| D18 | Workshop | C: advanced drag-and-drop workshop with preview, rotation, synergy, undo/redo and isolated practice | UI_UX.md; TECHNICAL_DESIGN.md |
| D19 | Visual effects | B: expressive, adaptive intensity; protect ball visibility and controls | ART_DIRECTION.md; UI_UX.md |
| D20 | Music | D: adaptive synthwave/electro-funk with subtle chiptune | AUDIO_DESIGN.md |
| D21 | SFX | C: mechanical + musical electronic hybrid | AUDIO_DESIGN.md |
| D22 | Difficulty/replayability | E: ascension tiers plus optional custom challenges | GAME_DESIGN.md |
| D23 | Development | D: physics first → modular → loop → polished vertical slice → expansion → balance/release | ROADMAP.md |
| D24 | Content scope | B: balanced scope; target 60 modules, 30 perks, 12 abilities, 20 rivals, 8 bosses, 6 starting machines, 5 circuits, 7 difficulty tiers | ROADMAP.md |
| D25 | AI autonomy | B: hybrid; autonomous approved implementation, fixes, tests and evidence-based numeric tuning; ask before creative/mechanical changes | AGENTS.md |

## Previously agreed balancing decisions (before the 25-question interview)
| Parameter | Agreement |
| --- | --- |
| Skill authority | Hybrid, numeric tuning/tests autonomous within authorized passes; new mechanics/RNG redesign require approval |
| Design philosophy | 70% skill / 30% luck, not a literal formula |
| Difficulty target | Beginner 10%, intermediate 35%, expert 70% complete-run victory rate |
| Economy philosophy | Controlled power fantasy |
| Simulations | Adaptive: 1k quick, 10k validation, 100k rare cases, per profile |
| Scope lock | No geometry, collision filtering, rendering, visual artwork or UI layout changes during balance pass |

See BALANCING.md for measurement definitions and safeguards.

## Provisional quantities and illustrative concepts
The 5-circuit/20-encounter structure (19 shops), timings, 50–60% build-zone target, offer counts, 7 difficulty tiers, content counts and vertical-slice targets are planning baselines, not hard guarantees. The recommended creative, enemy category and upgrade mixes are qualitative guidance, not drop or spawn probabilities. Character concepts, circuit names, candidate starting machines, module names/effects, examples of points/prices and keyboard sketches remain illustrative. Master palette is a proposed working palette rather than tested final UI tokens.

## Open questions — resolve before relevant milestones

| ID | Area | Unresolved decision / evidence needed | Before |
| --- | --- | --- | --- |
| O01 | Repository | Current architecture, implemented features, package scripts and conflicts with approved docs | Any development |
| O02 | Geometry | Actual table proportions, build-cell dimensions, permanent ramps/lanes, drain and usable build percentage | M1/M2 |
| O03 | Physics | Units/scale, gravity, mass, bounce/friction, timestep, collision/CCD, flipper geometry, angles, strength and return behavior | M1 |
| O04 | Input | Keyboard defaults/remapping, controller support, launch bounds, nudge strength, tilt rules and cradle/precision tuning | M1 |
| O05 | Workshop | Placement rules by module size/orientation, extra flipper control mapping, essential-route validation and effect adjacency | M2 |
| O06 | Workshop state | Practice isolation, inventory capacity/overflow, purchase commitment, undo/redo/refund boundaries and exit behavior | M2 |
| O07 | Content | Approve the actual first 12 modules, 6 perks, 3 abilities, including names, mechanics, visuals, risks and counterplay | M2–M4 |
| O08 | Score model | Event ordering, stacking rules, combo threshold/window/decay and reset, jackpot rules, caps, integer precision and drain/score tie ordering | M3 |
| O09 | Economy | Currency/unit, reward/income curve, starting money, prices, reroll escalation, freeze duration, resale and upgrade opportunity costs | M3 |
| O10 | RNG | Concrete pools, weights, pity triggers/resets, dead-roll definition, early-floor variance limits, seed policy and state isolation | M3 |
| O11 | Difficulty | Encounter/floor targets, profile assumptions, tolerance bands, no-brick/recovery acceptance metrics and human playtest protocol | M3/M6 |
| O12 | Opponents | Approve first rival roster and boss: identities, exact effects, counterplay, warning, durations, frequency | M3/M4 |
| O13 | HUD & menus | Actual layout dimensions, typefaces, scale/breakpoints, focus/input behavior, pause, controls/help and result screens | M4 |
| O14 | Analytics | Heatmap sampling, transparent overlay colors/legend, hit/contribution definitions, update frequency | M4 |
| O15 | Art | Final palette/contrast, pixel density, portrait production assets versus code-drawn workflow, original final art, table readability standards | M4 |
| O16 | VFX & accessibility | Effect intensity thresholds, durations, reduced flash/motion/shake behavior and validation | M4 |
| O17 | Audio | Audio engine, source/licensing, themes, motifs, layer transitions, channel limits, browser audio startup and volume defaults | M4 |
| O18 | Tournament | Final pacing, names/order, encounter selection, boss rotation and reward transitions; validate 30–50 min | M4/M5 |
| O19 | Unlocks | Unlock conditions, starting machine sidegrades, discovery/collection and run-history behavior | M5 |
| O20 | Ascension/endless | Actual difficulty tier names/modifiers, challenge combinations, endless scaling, termination and rewards | M5 |
| O21 | Persistence | Run save/resume, local/remote progression, schema versioning, replay determinism, seed sharing and data privacy | Before relevant state implementation |
| O22 | Release | Platform packaging, supported browsers/devices, performance budgets, release testing and distribution | M6 |
| O23 | Optional features | Daily challenges, competitive leaderboards and other online services are later candidates; not committed to 1.0 | Separate approval |

## Next decision
Review the documents and approve the baseline. Do not start implementation on the strength of the documentation request alone. After explicit Go, validate the current implementation and settle foundation-level physics and input details before changing Milestone 1.

## Repository baseline review (2026-12-23)

Read-only review of `timurkyt/FlipHero` at main commit `b1f2b72211f89d5ea2289c00bf939690a07ac0fe`. The current prototype already implements many systems. Preserve it; do not rebuild automatically. The new documents describe the intended design. The existing DESIGN.md and README.md are preserved, but should not override this approved direction. Findings are based on static source inspection, not gameplay or execution. No code was changed.

| Area | Observed baseline | Gap / action after approval |
| --- | --- | --- |
| Stack | package.json matches requested Phaser 3, Planck, React 19, Tailwind 4, Lucide, Vite 8 and Vitest. | Keep stack; verify installed tooling and run baseline tests/build on a suitable environment. |
| Physics | src/game/physics.ts has Planck bodies, revolute joints, contact events, fixed 120 Hz stepping and a launcher. tests/launch.test.ts checks lane exit at four power levels. | Validate actual game feel, flipper control/cradling, speed/tunneling and drain behavior; do not replace existing physics wholesale. |
| Skill/RNG | FlipHeroScene.ts triggerNudge uses Math.random for its lateral impulse and a cooldown; update also includes a random rescue nudge. | D05 and balance target require consistent direction-based control and approved tilt rules. Design separately from balance pass. |
| Placement | types.ts uses a freeform placement bay, spacing checks, protected routes; earlier grid helpers are retained. Scene supports selection, arranging and boost orientation. | D03/D18 require grid-based placement, previews and advanced workshop; decide migration of existing freeform builds and practice isolation before changing it. |
| Scoring | FlipHeroScene.ts handleBumperHit already multiplies base, build multiplier and combo, with random crits; values and modifiers are embedded in scene code. | Preserve working formula as baseline; extract typed pure balance data/math after approval, settle combo timing/action semantics and test. |
| Rivals | types.ts includes four rotating rivals and one recurring boss, every fifth stage; normal trait text shares increasing gravity. HP currently decreases by score. | D02/D08/D12 require distinct, fair challenges and a standard tournament of five circuits × four encounters, then optional endless. Decide transition from existing HP/endless structure; do not delete it now. |
| Shop | Scene drafts three eligible upgrades via sort with Math.random, with a starting loadout/module purchasing flow and coins/rewards. | Adaptive shop, pity, deterministic seeded streams, reroll/freeze/sell/investment rules require approved design and simulation. |
| Progression | Current run save and best stage/score use localStorage; saved offers restored. Existing README/DESIGN specify endless play and no meta-progression. | Horizontal unlocks, standard victory, ascension and optional endless are new target systems. Save migration and replay determinism are open. |
| Presentation | React HUD/overlays, code-drawn art and Phaser effects already exist; scene uses shake, flash and hitstop (early return during update). | Review visuals against new art/UX, ensure accessibility settings and assess hitstop effect on control. |
| Audio | src/game/audio.ts implements synthesized Web Audio cues, mute and per-event effects. | Keep useful cues; adaptive music and separate volume categories require further design. |
| Testing | Five active Vitest source files cover launch, features, records, persistence and scaling/grid checks; package.json has a balance script targeting scripts/balance.ts, which was absent from the inspected tree. | Confirm build/tests; add pure deterministic score/economy simulation and regression tests in approved work. No executed test results are claimed. |

### Recommended first authorized task

Milestone 1 should be a validation and improvement pass over the existing physics, not a new game scaffold. First establish a baseline with the repository's existing `npm run test`, `npm run lint` and `npm run build` scripts where available; then run a manual launch/flipper/nudge/drain playtest. Agree the deterministic nudge/tilt design and whether the existing table geometry should be retained for the first slice. Record actual failures and behavior; make the smallest approved correction with regression coverage. Later changes to tournament, shop, placement and presentation should be separate approved tasks.

The review does not establish that the current build runs or meets the new targets. No gameplay changes or test execution are included in this documentation PR.

## Milestone 1 — approved directional nudge implementation

**Decision:** preserve the existing table geometry and physics fixtures; implement deterministic left/up/right player nudges with the current cooldown. The existing Arrow Left/Right and Z/M flipper bindings remain; A/D are reassigned from alternate flipper keys to directional nudges to avoid simultaneous actions. W/Up selects the neutral upward nudge, and the existing HUD nudge button uses that same direction. Space/Down launch remains unchanged.

First-pass tuning preserves the original 420 px/s upward component, ±130 px/s lateral envelope, and 1.6-second shared per-ball cooldown. Left/right are diagonal upward kicks biased in the requested direction, not pure horizontal impulses. Nudges are unavailable while not playing, in the shooter lane, past the drain or in a special routed animation. No geometry, scoring, module, shop or RNG algorithms elsewhere were changed.

The existing automatic rescue now chooses an inward kick deterministically, retains its 1.2-second stall delay and 650 px/s upward kick, and excludes slow balls close to a held flipper. This is a conservative anti-stall/cradle safeguard, not proof of successful cradling in real play. The rescue timer resets on manual nudges and when leaving normal play. Final remapping, tilt rules, exact feel, the other gameplay randomness and full replay determinism remain open.

**Regression checks:** the baseline had 28 passing tests; five new physics foundation tests and thirteen nudge/rescue tests bring the passing suite to 46. TypeScript checking and production build pass locally. Actual gameplay feel requires a playtest. Existing Vite native config and bundle-size warnings are deferred; they are outside the current physics task.
