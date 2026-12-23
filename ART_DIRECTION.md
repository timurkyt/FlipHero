# Fliphero — Art direction

**Status:** Approved direction, with illustrative palette and candidate artwork pending (D07, D14–D16, D19).

## Identity
Hybrid neo-retro: expressive chunky pixel-inspired portraits and typography, crisp geometric mechanical playfield graphics, modern animation and a restrained vintage/contemporary arcade atmosphere. Underground arcade rivals become increasingly surreal. The table must feel like a physical pinball playfield and visibly transform from simple to elaborate during a run.

The visual hierarchy is ball and control geometry first; score and immediate cues second; decorative atmosphere last. Favor original designs, flat shapes, clear silhouettes and purposeful detail. Avoid mobile-game gloss, excessive neon/glow, ubiquitous gradients, blurry pixel upscaling and gratuitous borders. Reference games are inspiration only; do not reproduce their art, layouts, characters or assets.

## Master palette (illustrative working tokens; validate contrast)
| Role | Color |
| --- | --- |
| Background | #151B25 |
| Panels | #253142 |
| Primary text | #E9DFC7 |
| Score / money | #E5B65D |
| Control / utility | #5DB6A7 |
| Danger / enemies | #D96B65 |
| Rare upgrades | #9D91D9 |
| Common modules | #689CC8 |
| Highlights | #F4E9D1 |

Each circuit or opponent may have accent variations while the core UI remains recognizable. Colors must not be the only indication of rarity, validity, danger or meaning; use labels, shapes/icons and contrast as well. Exact tokens and accessibility contrast checks are not yet finalized.

## Visual treatment by element
| Element | Direction |
| --- | --- |
| Characters | Chunky pixel-inspired illustration, strong silhouette, expressive faces |
| Table | Flat front/top-down presentation, crisp mechanical shapes and clear paths |
| Modules | Stylized code-drawn mechanical graphics, differentiated by function |
| Ball | Smooth, bright and distinguishable from particles/ghost balls |
| Typography | Retro display type for identity/score, readable body type for information |
| UI | Flat structured desktop panels, restrained ornament |
| Background | Subtle atmosphere and texture |
| Particles | Pixel-inspired, responsive, clear at gameplay speed |

## Character portraits (D07)
Aim for exaggerated recognizable features without needless cartoonishness; roughly 6–12 dominant colors per character is a proposed art guideline. Small animations (blinking, combo reactions, defeat reactions) add personality. Portraits must read clearly at gameplay HUD size. The current graphics stack is code-drawn Canvas, Phaser Graphics and SVG, with no established image asset pipeline. Handcrafted external portrait assets would be a separate decision; no final character art exists in this package.

## Table visual requirements (D16)
Fixed rails/ramps/lanes and modules should look different from decorative surfaces; visible geometry must match actual gameplay boundaries. Make workspace grid, placement previews and effect ranges unobtrusive during play and clear in workshop mode. A launcher lane, main flippers, return paths and drain need recognizable silhouettes. The central modular area should grow visually with the build without losing navigation readability.

## Feedback escalation (D19)
| Event | Visual language |
| --- | --- |
| Normal hit | Small flash, points and mechanical response |
| Precision shot | Distinct accent and feedback popup |
| Combo | Animated multiplier and increasing particle energy |
| Synergy | Brief connection between interacting modules |
| Jackpot | Larger score animation and celebratory effects |
| Ball lost | Brief desaturation and clear remaining-ball cue |
| Rival defeated | Portrait reaction and victory sequence |
| Boss defeated | Distinctive, more significant celebration |

Ball, flippers and critical collision geometry remain visible through effects. Screen shake must be optional; reduced-motion and reduced-flashing options are required. No forced visual slowdown that impairs control. Adaptive intensity reflects significance, not just hit volume.

## Art approval checklist
- Is the design recognizably Fliphero, not a clone or generic arcade skin?
- Are ball and collision silhouettes readable in a crowded build?
- Do modules and enemy portraits remain distinguishable without color alone?
- Do major celebrations feel special and preserve player control?
- Does the result stay within the agreed art pipeline?

Open: final pixel density, typefaces/licenses, line weights, character-production workflow, exact geometry and sprite/detail standards, circuit-specific visual styles, animation/effect timings and performance budgets.
