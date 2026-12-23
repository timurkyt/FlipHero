# Fliphero — UI/UX specification

**Status:** Approved interaction direction (D17, D18, D19); final visual layout, sizing and bindings remain open.

## Screen composition
PC-first 16:9 desktop presentation, with the tall, flat pinball playfield dominating the center. Maintain a three-column layout aligned to the original concept.

| Left: player | Center: playfield | Right: opponent |
| --- | --- | --- |
| Score and target progress | Visible physical table and ball | Rival portrait and name |
| Remaining balls | Clear module activations | Signature ability and challenge |
| Build/combo multiplier | Minimal floating score feedback | Encounter context |
| Money and active perks | No analytics overlay by default | Expandable module performance |

A compact header can show circuit/stage and settings access. Default HUD displays decision-critical information only; secondary data is expandable. The shop and workshop expose more detail when players have time to make decisions. Do not cover the gameplay table with menus while a live ball requires control.

## Gameplay and analytics (D17)
- Keep current score, target, progress and remaining balls glanceable. Distinguish encounter score from run statistics, and build multiplier from combo multiplier.
- Explain the opponent ability before play, then keep a short summary visible or accessible during the encounter.
- Optional tactical analysis: transparent heatmap of ball paths and per-module hit counts/scoring contribution. The overlay must not obscure the real ball, flippers or routes. Use labels/legend and accessible colors, not exclusively red/green.
- Detailed statistics, perk descriptions and module details should be accessible without cluttering the default HUD.

## Workshop and shop (D10, D18)
Proposed screen composition retains the three columns: offers/inventory on left, editable table in center, selected module details and placement context on right. Display cost, affordability, category, effects and tradeoffs before purchase. Explain unavailable actions. Freeze and reroll controls should communicate their costs or consequences.

| Interaction | Required behavior |
| --- | --- |
| Select/drag module | Preview prospective placement on table before commit |
| Grid snap | Align to legal build cells |
| Rotate | Directional modules only, with orientation preview |
| Validity | Show allowed/blocked placement with text/icon as well as color |
| Effect radius | Optional visible range for selected module |
| Synergy | Highlight compatible neighbors and explain relevant effects |
| Undo/redo | Available within the workshop; transaction boundaries TBD |
| Rearrange | Free during workshop, without unauthorized rewards |
| Test mode | Practice balls without altering live run progression, score, money or RNG |
| Tooltips | Detailed module and perk descriptions |
| Start encounter | Clear action after placement validity is satisfied |

No workshop timer. Practice is a risk-free physical sandbox; clearly differentiate it from an actual encounter. Rules for purchase/refund/undo, inventory overflow and navigation away from the workshop must be decided before committing transactional behavior.

## Controls and settings
Provide remappable input for left/right flippers, launch strength, directional nudge and applicable abilities. The illustrative Shift / Space / WASD sketch is not a final binding specification. UI controls must communicate keyboard interactions and support alternatives to drag-and-drop where practical. Show appropriate invalid-placement and unavailable-action feedback. Establish focus behavior so UI interaction does not inadvertently activate gameplay controls.

Settings should include separate music, mechanical SFX, electronic SFX and interface volume; optional screen shake, reduced motion and reduced flashing. Color should not be the only cue for validity/danger, especially in analytics. Exact layout breakpoints, scaling, font sizes, gamepad support and accessibility testing plans remain open.

## Candidate screen inventory (not additional approved features)
Gameplay, workshop/shop, encounter introduction, run results, settings, starting-machine selection and progression/challenge menus follow from approved systems. Their final navigation, pause behavior, save/resume behavior and screen design are TBD.

## Acceptance checks
- Essential data is legible while following a moving ball.
- Opponent effect, remaining balls and target progress are understandable.
- Module changes cannot overlap fixtures or obstruct required routes.
- Practice mode has no run-economic side effects.
- Optional analytics can be disabled and are readable without color alone.
- UI layout, timing and controls do not degrade pinball performance or input responsiveness.
