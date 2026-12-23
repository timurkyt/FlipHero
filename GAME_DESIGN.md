# Fliphero — Game design document

**Status:** Approved direction / pre-production baseline (2026-12-23). Exact mechanics and values listed as open in [DECISIONS.md](DECISIONS.md) require design work before implementation.

## 1. Product and experience (D01, D06)

Fliphero is an original PC-oriented, modular pinball roguelite built with web technology. The core fantasy is transforming a basic machine into an increasingly powerful scoring engine and defeating arcade rivals.

**Experience pillars:** creative machine ownership, satisfying high scores and earned synergies, distinctive opponent challenges, and mechanical mastery. The recommended emphasis from the interview was 45% building, 30% rewards/jackpots, 20% battling rivals and 5% arcade competition; these are illustrative creative proportions, not gameplay weights or drop rates. The primary fantasy is the machine builder; jackpots provide reward excitement and rivals provide progression.

The setting is an underground arcade tournament that grows increasingly surreal. Early rivals are relatively grounded; later opponents and challenges become stranger. Avoid making it exclusively a casino theme. No commercial forecast is implied by these design choices.

## 2. Core gameplay (D02–D05)

### Encounter flow
1. Present a rival, their score target and their unique ability before play.
2. Play the machine using enhanced pinball controls. Each encounter begins with three balls by default.
3. Score accumulates across balls within the encounter. Reach the target to immediately clear the encounter; if the ball allowance is exhausted without reaching it, the run ends.
4. Reward success, enter the shop/workshop, purchase and rearrange modules, then face the next encounter.
5. The next encounter resets the ball allowance to its default (subject to approved effects); encounter score is separate from the next target.

No independent enemy health system, rival scoring AI, or persistent player health is required by the approved design. Opponent effects modify the challenge rather than racing the player against a random score.

### Table construction (D03, D16)
Use a hybrid table with fixed infrastructure and grid-based customizable zones. Permanent main flippers, launcher, outer lanes and key ramps preserve recognizable pinball. The upper zone focuses on precision shots and ramps, the middle on modules and the lower on recovery/flippers. Target roughly 50–60% of usable playfield for customization; validate geometry before locking the figure. Modules may have differing sizes, orientations and adjacency synergies. Extra flippers can open additional shot opportunities. Prevent overlap and obstruction of essential lanes.

### Player control
Enhanced traditional pinball: separate left/right flipper control, controllable launch strength, directional nudging with a limited tilt meter, ball cradling, precision ramp/module shots and timing-based combos. Additional active abilities should be rare upgrade discoveries, not baseline controls. They must complement physics rather than substitute for skill. Remappable controls are intended; actual key bindings, nudge limits and timing values remain open.

## 3. Rivals and bosses (D02, D06–D08)

Every rival has a signature ability, recognizable personality and gameplay identity. Opponents must be:
- **Telegraphed:** ability and consequences communicated before play.
- **Counterable:** a viable player response exists.
- **Distinctive:** the rules shape decisions or execution.
- **Fair:** no legitimate build is made entirely unusable by surprise.

Prioritize challenge-based and risk/reward opponents, then rule-changing opponents; use disruptive effects sparingly. Interview distribution: roughly 35% challenge-based, 30% risk/reward, 25% rule-changing, 10% disruptive (illustrative design mix). Examples discussed, not approved roster or effects:

| Concept | Candidate challenge |
| --- | --- |
| Rookie | Introductory challenge |
| Mechanic | Module interference |
| Gambler | Changed reward odds with greater jackpot upside |
| DJ | Timing and combo challenges |
| Collector | Varied module hits |
| Magician / Ghost | Phantom or distracting balls |
| Titan | Altered ball weight |
| Timekeeper | Timed scoring windows |
| Champion | Mechanical mastery |

Bosses should present distinctive rule challenges and memorable personality. Exact roster, names, visuals, abilities, counterplay, duration and boss scheduling require design approval. Any physics-changing enemy concept requires a separate authorized gameplay task, not a balance pass.

## 4. Upgrades and machine builds (D09)

The complete hybrid upgrade system combines physical modules (primary), passive perks (global build support) and rare active abilities (additional skill expression). Suggested emphasis: 70% / 20% / 10%, not fixed inventory or drop ratios.

| Family | Role | Candidate examples (not final items) |
| --- | --- | --- |
| Scoring | Generate points and multipliers | Bumpers, targets, multiplier gates |
| Control | Influence ball routing | Extra flippers, magnets, directional gates |
| Chance | Controlled random opportunities | Reels, mystery targets, jackpot generators |
| Utility | Recovery or special ball interactions | Teleporters, duplicators, ball savers |
| Economy | Future purchasing power | Income, shop opportunities |
| Synergy | Amplify complementary interactions | Adjacency, effect copying, combo extension |

Encourage earned powerful builds while preventing infinite loops and low-cost dominant choices. Candidate archetypes: Jackpot Machine (hit-triggered reel rewards), Combo Engine (precision and multiplier synergy), Multiball Factory (multiple balls and chain hits). Their concrete mechanics, prices, odds and limits are TBD.

## 5. Shop and workshop (D10, D18)

After encounters, offer an adaptive shop with investment choices: buying, paid rerolls with rising per-visit cost, offer freezing, reduced-value selling, saving and economy-focused upgrades. Use build-aware soft weighting without guaranteeing desired synergies. Include affordable options when a valid affordable offer exists, and pity protection against unhelpful shops. No shop timer.

Initial proposed offer counts: three physical modules, two passive perks, occasional active abilities. Counts, price ladder, income, resale and freeze rules remain tuning/design questions. Preserve meaningful opportunity costs.

During the workshop, rearrange modules freely between encounters using grid snapping, rotation, placement validation, previews, effect radii, synergy indicators and undo/redo. An optional practice mode permits test balls without spending real balls, generating rewards, score or persistent upgrades, or advancing run RNG. See [UI_UX.md](UI_UX.md).

## 6. Scoring (D11)

Use dynamic scoring:
```text
Points earned = base module points × build multiplier × skill combo multiplier
```
This is the approved scoring model at a conceptual level. Calculation order for special effects, additive/multiplicative stacking, precision, combo expiry, caps and exceptions remain open. Base points reward meaningful hits; build multiplier rewards construction and investment; combo multiplier rewards consecutive skilled shots. Chance-based rewards may enhance these, but must not dominate outcomes. Spectacular late-game numbers are encouraged when earned. See [BALANCING.md](BALANCING.md).

## 7. Tournament, progression and replayability (D12, D13, D22)

Initial standard run target: 30–50 minutes with optional endless continuation after victory. Start with five circuits, each with three regular rival encounters and a boss (20 encounters, 19 inter-encounter shops in a successful standard run). This is a prototype target subject to measured pacing; the 90–150 second average per encounter plus its shop is not a hard timer.

Candidate thematic progression (names not final): Local Arcade → Underground → Neon District → Afterhours → Grand Championship. Challenge complexity, spectacle and machine power grow over the run.

Horizontal permanent progression only: unlock modules, perks, alternative starting machines, opponents/challenges, cosmetics and other play options. No permanent bonuses to base scoring, starting money, balls or shop odds. Starting machine variants should be sidegrades, with meaningful tradeoffs. Classic, Gambler, Engineer and Speedster were illustrative concepts, not final specs.

After standard victories, unlock progressively harder ascension tiers and optional custom challenge modifiers. Challenge should grow via strategic complexity, not worse controls, unavoidable drains or raw score inflation alone. Seeded runs, run history, personal records, achievement/module collections and optional endless mode support replayability. Daily challenges and competitive leaderboards are future candidates, not launch commitments or mandatory participation.

## 8. Production targets (D23, D24)

| Content | Vertical slice | Full release target |
| --- | ---: | ---: |
| Physical modules | 12 | 60 |
| Passive perks | 6 | 30 |
| Active abilities | 3 | 12 |
| Regular opponent roster | 3 | 20 |
| Unique bosses | 1 | 8 |
| Circuits in a standard run | 1 | 5 |
| Starting machines | 1 | 6 |
| Difficulty tiers | TBD | 7 |

Roster sizes refer to available content, not the number seen in a single run. Proposed module breakdown (not quotas): 15 scoring, 12 control, 10 chance, 9 utility, 8 synergy, 6 economy. Quality and distinctiveness matter more than quantity. Follow the physics-first [ROADMAP.md](ROADMAP.md).
