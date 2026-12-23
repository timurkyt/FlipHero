# Fliphero — Balancing and economy

**Status:** Approved balance philosophy and provisional statistical targets. Aligned with the existing pinball-roguelite-balancing skill (v1.0); not a replacement or installation of that skill.

## 1. Principles
- Target **70% skill / 30% luck** as design philosophy, not a literal scoring formula or validated variance estimate.
- Execution levers are deterministic: ramp aiming, combo timing, flipper control and nudge timing. Controlled luck covers shop pools, drop weights and slot/reel outcomes.
- A strong player should be able to recover from unfavorable opportunities. Luck creates opportunities, not guaranteed wins.
- No pure-RNG bricking: bounded early-floor variance, pity timers and soft caps on consecutive dead rolls; clear risk/reward on every upgrade. Missing safeguards need approval of concrete mechanics before implementation.
- Controlled power fantasy: earned extreme builds and nonlinear synergies are welcome. Assess cost, rarity, execution, risk and opportunity cost before nerfing them. Detect dominant cheap upgrades, dead purchases, unintended infinite loops and runaway compounding.
- Balance values (scores, multipliers, probabilities, prices, targets and relevant limits) belong in typed configuration or validated JSON separated from rendering and React.

## 2. Initial standard-run targets

Measure on complete standard runs using starting equipment and no permanent progression bonuses (horizontal unlocks only). These are provisional tuning targets, not observed win rates and not floor clear rates.

| Skill profile | Full-run victory target |
| --- | ---: |
| Beginner | 10% |
| Intermediate | 35% |
| Expert | 70% |

Define skill profiles via documented assumptions for shot accuracy, ball survival, combo timing, nudge execution and shop decisions where applicable. Keep profiles constant when comparing candidates. Use baseline/validation seeds across profiles and across RNG variation. If estimating relative skill/luck influence, state the chosen outcome, method, interactions and uncertainty. Test results are not human gameplay telemetry.

No specific per-floor targets, tolerances or player-profile parameters have been approved. Do not invent authoritative thresholds to make a simulation pass.

## 3. Scoring and economy model

Conceptual score per eligible event:
```text
Points = Base points × Build multiplier × Skill combo multiplier
```

Pure scoring logic should own the formula and configured limits. Special event order, stacking, precision, reset/decay, jackpots and numeric cap policy await design. Offer a range of build paths without forcing every upgrade to have equal value. Evaluate point contribution relative to available space, cost and skill demands.

Adaptive shop: build-aware soft weighting, reasonable affordable opportunities where possible, paid escalating rerolls, offer freeze, reduced-value selling, investment/save decisions and free workshop rearrangement. Tune existing shop protection parameters and probabilities with evidence. Pity reset rules, eligibility, escalation weights, shop refresh, prices, currency/income and resale semantics are unresolved until approved.

## 4. Adaptive simulation strategy (agreed before D01–D25)

| Purpose | Approximate runs per player profile |
| --- | ---: |
| Quick iteration | 1,000 |
| Balance validation | 10,000 |
| Rare-event investigation | 100,000 |

Use pure TypeScript simulation and math tests runnable via Vitest without Phaser, Planck, React, DOM or rendering dependencies. Reuse production balance math and documented abstractions of pinball skill and events. Numerical parameters must be validated for bounds, finite values, weight normalization/eligibility and invariants as appropriate. Do not claim to model actual trajectories unless evidence supports it.

- Control randomness with seeded reproducible sources; avoid Math.random in seeded test paths.
- Use matching seeds, profiles and policies for before/after comparisons; independent validation seed sets guard against overfitting. Isolate random streams where appropriate (e.g. shop versus reel).
- Exact unit tests for deterministic calculations and invariants; justified statistical tolerances for stochastic outcomes.
- Keep routine test runs fast; heavy validation through an explicit command consistent with repository conventions. Determine actual commands after reading package.json.
- Report sample size, uncertainty (e.g. confidence intervals for clear rates), assumptions and limitations. Increase sample size when required; zero observed failures is not proof of impossibility.
- Pair simulation with actual playtests when testing game feel. Don't present simulated behavior as player telemetry.

### Required metrics where applicable
| Metric | Definition / interpretation |
| --- | --- |
| Expected score per ball | Mean score contribution of modeled eligible balls; specify treatment of multiball |
| Score distribution | P5, median (P50), P95 and extreme values |
| Floor clear rate | Fraction of attempts of a particular encounter that reach its target |
| Run victory rate | Share of standard run attempts clearing the complete tournament |
| Bust rate | Define explicitly; default encounter bust means exhausted allowed balls before target |
| Progression | Distribution of encounters/circuits reached |
| Economic health | Affordability, spend/save tradeoffs, upgrade efficiency and purchase diversity |
| Synergy strength | Compare combined versus individual effects, cost and execution |
| RNG fairness | Drop frequencies, consecutive dead rolls, pity effectiveness, early variance and recovery rates |
| Robustness | Seed/profile/parameter sensitivity, invalid values and exploit regressions |

If a metric cannot be modeled faithfully, mark it unavailable and explain the evidence needed. Avoid false precision and overly optimistic averages that hide unfavorable tails.

## 5. Balance pass workflow
1. Inspect actual rules, configurations, package scripts, existing tests and instructions.
2. Define hypothesis, metrics, scope and acceptance criteria; obtain approval for consequential missing rules.
3. Establish baseline using the existing tests and recorded seed/profile/sample sets.
4. Propose the smallest coherent change and explain risk/reward.
5. For each proposal, add/update pure Vitest simulation or math tests. Re-run baseline/candidate with matched seeds, validate independently.
6. Tune only authorized existing numeric parameters; run relevant tests and project checks.
7. Compare distributions and uncertainty; investigate regressions, iterate where justified.
8. Inspect the diff, report changes and unresolved issues. Never weaken a test merely to pass.

## 6. Scope lock and permissions
Autonomously inspect, tune existing scores/multipliers/odds/prices/targets/pity parameters, and add or update balance tests within an authorized task. Ask before adding mechanics, introducing new pity systems, changing RNG algorithms/semantics, materially changing agreed balance targets or redesigning economy.

No Planck.js fixture geometry, collision filtering, physical behavior, Phaser drawing, SVG/Canvas artwork or Tailwind/React layout changes during a balance pass. Do not alter UI or physics to make a balance target pass. A separate authorized task can tackle those issues.

## 7. Balance report template
- Problem/hypothesis; scope and approval status.
- Baseline versus candidate results, with seed sets, profiles, N and uncertainty.
- Config changes (old → new) and rationale.
- Risk/reward tradeoffs, adverse-tail behavior and regressions.
- Files changed, actual test commands and observed results.
- Open assumptions, missing telemetry, approval needs and next step.

## 8. Outstanding design work
See [DECISIONS.md](DECISIONS.md) for the open-question list. No numerical balance configuration or test code is included in this pre-production package.
