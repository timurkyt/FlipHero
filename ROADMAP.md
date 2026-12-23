# Fliphero — Development roadmap

**Status:** Pre-production; no gameplay implementation authorized yet. D23 incremental hybrid strategy and D24 balanced content scope.

## Gate 0 — Documentation and owner approval
Review this package and the read-only repository baseline in DECISIONS.md, and resolve milestone-blocking questions. Reuse and validate the existing prototype rather than starting from scratch; identify any divergence from the intended TypeScript stack/design. Wait for explicit **Go** before gameplay implementation. Do not front-load the full game's content.

## Milestones
| Milestone | Work in scope | Acceptance evidence |
| --- | --- | --- |
| 1 — Physics foundation | Ball, flippers, launcher, nudging, ramps/lanes, collisions, recovery and drain; approved geometry/control decisions | Responsive controls, reliable contacts and drains, reproducible representative tests and actual enjoyable pinball play checks before roguelite content |
| 2 — Modular machine | Build zones, grid, placement/rotation/validation, initial modules and synergies, isolated workshop practice | Different legal configurations produce meaningful play differences; overlapping/obstructing placements rejected; practice leaves run state and RNG unchanged |
| 3 — Playable roguelite loop | Score targets, three-ball encounters, rivals, shop/economy, scoring and progression with approved rules | A complete miniature tournament works; clear/bust transitions correct; economy and scoring tested with seeded simulations |
| 4 — Polished vertical slice | One complete circuit, final-quality HUD, workshop, representative characters, sound, effects and a boss | One coherent playable circuit from start to finish; understandable enemy counterplay, accessible feedback, responsive controls and human playtest findings |
| 5 — Content expansion | Remaining circuits, rivals/bosses, modules, perks, abilities, sidegrade starting machines, ascension/challenges and endless mode | Standard tournament playable; content approved individually or in coherent batches; distinctive builds and encounters, no blocking regressions |
| 6 — Balance and release preparation | Data-driven tuning, statistical simulations, human playtests, accessibility, performance and bug fixes | Reported before/after balance evidence, verified builds/tests and real-play findings; release blockers resolved or explicitly accepted |

These are quality gates, not dates. Balance design and tests accompany earlier milestones; final balancing is not an excuse to delay basic correctness. Any check not performed remains unverified.

## Content planning
| Content | Slice target | 1.0 target |
| --- | ---: | ---: |
| Physical modules | 12 | 60 |
| Passive perks | 6 | 30 |
| Active abilities | 3 | 12 |
| Regular opponent roster | 3 | 20 |
| Unique bosses | 1 | 8 |
| Circuits per standard run | 1 | 5 |
| Starting machines | 1 | 6 |
| Difficulty tiers | TBD | 7 |

Proposed full module-family mix: 15 scoring, 12 control, 10 chance, 9 utility, 8 synergy, 6 economy. Initial standard tournament: three regular opponents and one boss per circuit, five circuits, 20 total encounters; roster variety does not imply all opponents appear in one run.

Target one successful standard run at 30–50 minutes with optional endless continuation. Validate real pacing before expanding encounter counts. Prioritize quality, distinctive choices and performance over content quotas. Daily challenges and competitive leaderboards are later candidates, not initial release gates.

## Development priorities
1. Physics correctness.
2. Responsive controls.
3. Gameplay depth.
4. Maintainable architecture.
5. Visual and audio polish.
6. Content quantity.

## Per-increment handoff
State the milestone/task, design decisions and approvals, files changed, test commands and actual outcomes, gameplay checks, assumptions or limitations, remaining blockers and next recommended task. Commit verified milestones only within the authorized Git workflow. The next immediate step is owner review of these documents and, after Go, resolving foundation-level physics and control details before implementation.
