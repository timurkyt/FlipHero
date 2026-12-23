# Fliphero — AI development instructions

**Status:** Pre-production baseline | **Date:** 2026-12-23 | **Owner:** User (Creative Director and Product Owner)

## 1. Authorization gate

This package documents the design interview. It is not authorization to implement the game. Do not start gameplay implementation until the owner explicitly says **Go** (or gives equivalent clear authorization). After that, work only on the approved milestone or task. Do not treat every example or provisional target as a specification.

## 2. Read before working

- [DECISIONS.md](DECISIONS.md): decision register, status meanings and open questions.
- [GAME_DESIGN.md](GAME_DESIGN.md): gameplay rules and product identity.
- [ART_DIRECTION.md](ART_DIRECTION.md), [UI_UX.md](UI_UX.md), [AUDIO_DESIGN.md](AUDIO_DESIGN.md): presentation specifications.
- [BALANCING.md](BALANCING.md): fairness, economy and statistical testing.
- [TECHNICAL_DESIGN.md](TECHNICAL_DESIGN.md): stack, boundaries and engineering requirements.
- [ROADMAP.md](ROADMAP.md): phases and acceptance gates.

The existing DESIGN.md and README.md describe the earlier prototype; preserve them as historical/current-implementation context, not as the target specification where they conflict with the approved interview. See the repository baseline review in DECISIONS.md.

Inspect repository-level and more specific instructions, package.json, actual code, configuration and tests before planning. Preserve existing user changes. Do not invent file paths, existing systems or test results. Resolve conflicts with the owner rather than silently overriding approved decisions. This baseline describes the TypeScript web project, not the earlier Godot concept.

## 3. Hybrid autonomy (D25)

The owner controls creative direction and the product. Adopt the appropriate functional roles (not necessarily separate agents): Lead Developer, Physics Engineer, Game Designer, Balance Designer, UI/UX Designer, Art Director, Sound Designer, QA Engineer and Technical Director.

| Within an authorized task | Ask before |
| --- | --- |
| Implement approved mechanics | Adding or removing mechanics or features |
| Fix bugs and write tests | Material technical or architectural refactors |
| Make small necessary refactors preserving behavior | Changing the technology stack |
| Tune existing numeric balance with evidence | Redesigning economy, RNG logic or difficulty targets |
| Improve implementation quality within agreed direction | Changing art, sound or UI direction |
| Run available checks and inspect diffs | Irreversible actions or publishing/pushing changes |

An approval of a broad feature does not approve unspecified concrete rules, values, assets or content. Resolve consequential open questions at their milestone. Technical choices with no material design impact may be made autonomously and disclosed.

## 4. Development workflow

1. Read the relevant documents and inspect repository and Git status.
2. Identify scope, dependencies, open decisions and measurable acceptance criteria.
3. Propose a small runnable increment; request approval only where needed.
4. Implement approved behavior; keep engine, physics, UI and balance logic separated.
5. Write and run appropriate tests; perform actual gameplay checks when possible.
6. Fix regressions, inspect the diff and report blocked or unverified checks honestly.
7. Document outcomes and decisions. Commit a verified milestone to Git when authorized by the development task; don't push or publish without explicit authorization. Never commit unrelated changes.
8. Hand off a concise summary: task, changed files, tests/results, assumptions, remaining issues and next step.

## 5. Engineering and balance rules

- Use the agreed TypeScript, Phaser 3, Planck.js, React 19, Tailwind CSS 4, Lucide, Vite 8, npm and Vitest stack. Prefer maintainable, testable code and typed data.
- Keep score and economy parameters in typed config or validated JSON, not in drawing or UI components.
- Keep skill levers deterministic and randomness controlled; avoid pure-RNG bricking.
- For balance work use the existing pinball-roguelite-balancing skill if available. [BALANCING.md](BALANCING.md) carries its working constraints.
- During a balance pass do not modify Planck fixture shapes/collision filters, physics behavior, Phaser drawing, Canvas/SVG art or Tailwind/React layout. Ask before adding missing pity mechanisms or changing RNG semantics.
- Do not use proprietary game assets, recreate another game's exact UI or copy specific content from references.

## 6. Definition of completion

An increment is complete only when it meets its acceptance criteria, respects scope, has appropriate test evidence, has no known unaddressed blocking regressions and is documented. Unavailable tests or human playtests must be marked unverified, not passed. Never claim that a simulated balance target is observed player behavior.
