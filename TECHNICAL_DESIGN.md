# Fliphero — Technical design

**Status:** Stack and boundaries agreed; architecture outline is a design constraint, not a claim about existing implementation. The original package was drafted before repository inspection. A later read-only baseline review in DECISIONS.md records observed implementation differences; this document specifies the intended direction, not a rewrite plan.

## 1. Stack
| Tool | Responsibility |
| --- | --- |
| TypeScript | Typed gameplay logic, domain state and configuration |
| Phaser 3 | Game engine, rendering, input integration and loop |
| Planck.js | Box2D-based physical bodies, fixtures and contacts |
| React 19 | HUD, shop, menus and workshop interface |
| Tailwind CSS 4 | UI styling |
| Lucide | Interface icons |
| Vite 8 / npm | Build and development tooling / dependencies |
| Vitest | Unit, integration where applicable, and seeded balance tests |
| Canvas / Phaser Graphics / SVG | Original code-drawn art, no existing image asset pipeline |
| Git | Version control |

Verify installed versions and supported APIs in repository package metadata as work begins. Do not replace the stack or introduce major dependencies without approval.

## 2. Separation of concerns

Conceptual dependency boundaries (not proposed repository paths or mandatory class/interface names):

```text
Input → Gameplay / encounter state ← Balance configuration
                      ↕
               Physics adapter (Planck)
                      ↓
                  Domain events
                   /        \
      Phaser rendering        React UI
                   \        /
                    Audio/feedback

Pure math + seeded simulation → same balance configuration and scoring rules
```

- **Gameplay domain:** encounter score/target, ball allowance and completion, modules/perks, shop/economy, progression and approved modifiers.
- **Physics adapter:** actual simulation, collision contact handling, flipper actuation, launch and nudge behavior. Gameplay reads meaningful effects without rendering code becoming the rule authority.
- **Presentation:** Phaser draws the table, ball and physics-driven feedback; React presents HUD, menus and shop/workshop. Do not duplicate authoritative score or economy calculations inside components.
- **Configuration:** typed, centrally defined, validated balance data and content parameters. Keep numeric balance data independent of renderer.
- **Audio/feedback:** respond to gameplay events; do not mutate physics, economy or RNG.
- **Simulation/testing:** pure scoring/economy model with documented physical abstractions and reproducible seeds.

Exact event APIs, state ownership implementation, persistence, file locations, input event mapping and adapter interface names are not finalized. Inspect the actual repository and follow its standards rather than replacing them wholesale.

## 3. Physics foundation requirements
- Establish responsive, physically meaningful left/right flipper motion, ball launch, gravity, collision robustness, recovery lanes and drains.
- Confirm consistent simulation timing and investigate fast-moving ball tunneling under representative loads. Choose integration/update strategy and collision tolerances through tests and actual play.
- Ensure UI and effects cannot interfere with controls or the simulation.
- Preserve meaningful cradling, nudge and aiming mechanics; do not simulate skill with random hit success in actual gameplay.
- Enemy or module effects that change physics require approved specifications and tests in a gameplay/physics task. Do not alter fixtures or collision filtering as part of numeric balancing.

Exact dimensions, ball radius/mass, restitution, friction, gravity, timestep, CCD/bullet options, flipper geometry, angles, force, launch limits and nudge/tilt are open. No defaults have been committed.

## 4. Workshop and run state
Separate live encounter state from editable workshop state. Validate overlap, orientation, build-zone boundaries and essential lanes before applying placements. During a live encounter, respect approved gameplay rules; no free rearrangements mid-ball are implied.

Practice mode must not consume real balls, grant points/rewards or persistent upgrades, or advance live-run RNG. Its state and teardown must preserve the committed build/run. Exact transaction behavior (purchase, sell, refund, freeze, undo, overflow and save/resume) remains open.

Use authoritative encounter transitions: target met → clear once; allowed balls exhausted short of target → run ends once. Define ordering for simultaneous scoring and drain events before implementing such edge cases. Keep game rules explicit and testable.

## 5. Quality and testing
- Unit tests for deterministic math, configuration invariants and domain transitions.
- Seeded Vitest balance simulations per [BALANCING.md](BALANCING.md).
- Appropriate integration tests for physics/contact routing, module placement and run/UI transitions once their behavior is specified.
- Actual gameplay checks for aiming, launch, ball visibility, collision robustness, input responsiveness and audio/visual readability. Automated simulations alone cannot establish fun.
- Verify build, existing tests and available quality checks via actual repository commands. Do not fabricate success.
- Keep renderer and UI performant with representative dense tables and multiball. Specific frame-rate, platform/browser and device budgets require agreement.

## 6. Git and rollout
Use small, reversible changes within authorized milestones. Review diffs, preserve unrelated work and commit verified milestones when authorized; never push or publish without authorization. Record unresolved design implications and test limitations. This document neither authorizes code changes nor specifies a deployment model.

## 7. Technical decisions needed
Inspect current baseline; settle physics units/geometry/timestep, input bindings and accessibility testing, config schema and validation, deterministic RNG and replay requirements, event contracts, workshop state isolation, save/versioning, asset/audio strategy, performance budgets and deployment/browser targets before relevant implementation milestones.
