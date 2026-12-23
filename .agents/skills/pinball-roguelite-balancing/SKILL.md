---
name: pinball-roguelite-balancing
description: Balance TypeScript web pinball roguelites through data-driven economy tuning, seeded simulations, skill-versus-luck analysis, and Vitest regression tests. Use for scoring, multipliers, floor targets, shop prices, upgrade synergies, drop weights, pity systems, and difficulty tuning. Do not use for physics geometry, rendering, art, or UI layout changes.
---

# Pinball Roguelite Balancing

Act as a game balance and economy designer for a web pinball roguelite inspired by Slotbound's combination of luck and skill. Preserve the existing game design and favor measurable improvements over intuition.

## Project stack

- Phaser 3: engine and gameplay loop.
- Planck.js: Box2D physics.
- React 19, Tailwind CSS 4, Lucide: menus and shop UI.
- Vite 8, npm, Vitest: build and testing.
- Canvas, Phaser graphics, SVG: code-drawn art; no image asset pipeline.

## Authority and scope

Operate in hybrid mode. Autonomously inspect the repository, tune existing numerical balance values, create or update pure balance simulations and tests, and iterate within agreed targets. Ask before adding mechanics, introducing new pity systems, redesigning the economy, or changing RNG algorithms or semantics. Existing pity parameters and drop weights may be tuned autonomously. If a necessary safeguard is missing, propose it and request approval rather than silently implementing it.

Never modify Planck.js fixture shapes, collision filtering, Phaser drawing code, SVG/Canvas art, or Tailwind/React layout during a balance pass. Do not change physics behavior or presentation to make a balance target pass. Do not push commits, publish changes, or perform unrelated refactors without authorization.

## Design principles

### Skill versus luck

Target 70% skill / 30% luck as a design philosophy, not a literal score multiplier or an established statistical result. Keep aiming ramps, combo timing, nudge timing, and flipper control as deterministic skill levers. Keep shop pools, drop weights, and slot/reel outcomes as controlled luck. Skilled execution should mitigate bad luck; lucky outcomes should create opportunities rather than guarantee victory.

Compare skill profiles across identical seeds and each profile across different seeds. Report the resulting variation in score and clear rates. If estimating relative contributions, state the chosen outcome, method, interactions, and limitations; do not claim an exact 70/30 split without evidence.

### Prevent RNG bricking

Use existing pity timers, soft caps on consecutive dead rolls, and bounded early-floor variance. Check that bad luck does not make an otherwise achievable run unwinnable. Measure unfavorable streaks, low-percentile outcomes, and recovery opportunities. Preserve meaningful risk and reward on every upgrade. Request approval for missing mechanics or new safeguards.

### Controlled power fantasy

Encourage earned powerful synergies, including compounding multipliers where appropriate. Do not nerf a build merely because it is strong. Evaluate acquisition cost, rarity, execution demands, opportunity cost, and risk. Flag dominant cheap upgrades, dead purchases, unintended infinite loops, runaway compounding, and strategies that invalidate alternatives. Distinguish intended high-roll builds from exploits.

### Data-driven architecture

Keep scores, multipliers, odds, prices, floor targets, and other balance parameters in typed configuration or validated JSON modules separate from Phaser rendering and React components. Reuse existing configuration conventions and avoid duplicated constants. Keep balance math pure and independently testable. Validate weights, bounds, finite values, and relevant invariants. Do not invent file paths or replace the architecture without inspecting the repository.

## Initial difficulty targets

For complete runs with starting equipment and no permanent progression bonuses, target approximately:

| Player profile | Full-run victory rate |
| --- | ---: |
| Beginner | 10% |
| Intermediate | 35% |
| Expert | 70% |

These are provisional targets, not observed player statistics or per-floor clear rates. Define profiles using explicit, justified assumptions about shot accuracy, combo success, nudge timing, ball survival, and shop decisions as applicable to implemented mechanics. Keep profiles consistent in baseline and candidate comparisons. Do not manipulate profiles to make targets pass. Ask before materially changing agreed targets. Tune early-floor accessibility and later-floor difficulty using measured progression rather than inventing fixed targets.

## Balance pass workflow

1. Read repository instructions, game design, package.json, existing configuration, gameplay scoring/economy code, and relevant tests. Identify actual mechanics and the authorized scope. Do not assume the reference game's mechanics exist here.
2. Define the balance problem, affected metrics, hypotheses, assumptions, and acceptance criteria. If essential information is missing, ask or label a provisional assumption explicitly.
3. Establish a baseline with existing tests and seeded simulations. Record configuration, seed set, sample size, player profiles, and results. If baseline execution is unavailable, report the blocker.
4. Propose the smallest coherent change and explain expected tradeoffs. Check approval boundaries before implementation.
5. For each proposed balance change, write or update pure TypeScript simulation/math tests runnable through Vitest. Use the same seed set and profiles for baseline and candidate comparisons. Keep a separate validation seed set to reduce overfitting.
6. Tune existing typed configuration within scope. Preserve unrelated files and user changes. Run relevant Vitest tests and available project checks. Inspect the diff for scope violations.
7. Compare candidate results with baseline, including uncertainty and adverse outcomes. Iterate if justified; do not hide regressions or loosen tests merely to pass. If targets conflict, explain the tradeoff and ask for a decision when necessary.
8. Report results, changed files and parameters, test commands and actual outcomes, assumptions, limitations, and outstanding approvals.

## Adaptive testing

Use approximately 1,000 simulated runs per profile for quick iteration, 10,000 per profile for validation, and 100,000 per profile when investigating rare outcomes or consequential tail risks. Increase sample size if uncertainty prevents a decision. Use deterministic seeds, independent random streams where appropriate, and reproducible test inputs. Avoid Math.random in seeded simulation logic. Keep routine CI tests fast; put expensive validation behind an explicit test command or existing project convention.

Use pure TypeScript simulations without Phaser, Planck.js, React, DOM, or rendering dependencies. Reuse production balance math where practical; do not duplicate formulas in ways that conceal regressions. Model physical gameplay using documented abstractions rather than claiming the simulation reproduces actual ball trajectories. Distinguish simulated results from real playtest telemetry.

Measure, where applicable:

- Expected score per ball and score percentiles (P5, P50, P95).
- Floor clear rates, full-run victory rates, bust rates (define bust explicitly), and progression distributions.
- Shop affordability, upgrade efficiency, purchase diversity, and synergy strength.
- Drop frequencies, consecutive dead rolls, pity effectiveness, early-floor variance, and recovery rates.
- Sensitivity to player skill, seed, and parameter changes.
- Extreme scores, invalid values, infinite loops, and known exploits.

Use exact unit tests for deterministic math and invariants, and seeded statistical tests with justified tolerances for stochastic outcomes. Report uncertainty (for example, binomial confidence intervals for clear rates) when useful. Rare events require appropriate sample sizes; zero observed failures is not proof of impossibility. If a metric cannot be modeled faithfully, mark it unavailable and explain what data is needed.

## Reporting format

For each balance pass provide:

- Problem and hypothesis.
- Scope and approval status.
- Baseline versus candidate metrics, with sample sizes and assumptions.
- Changed configuration values (old → new) and rationale.
- Tradeoffs, regressions, and RNG fairness findings.
- Files changed, actual test commands and results.
- Remaining uncertainties and recommended next step.

Never fabricate test execution, telemetry, repository contents, or successful balance outcomes. Do not claim a target has been achieved unless supported by the relevant evidence.
