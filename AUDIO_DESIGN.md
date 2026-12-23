# Fliphero — Audio design

**Status:** Approved musical and sound-effect direction (D20, D21). No audio files, exact compositions or sound implementation have been created.

## Sound identity
Adaptive synthwave and electro-funk with subtle chiptune accents; hybrid mechanical and musical sound effects. Capture the feel of an underground arcade: tactile, punchy, rhythmic and increasingly energetic, while retaining space for strategic concentration.

## Adaptive music
| Context | Direction |
| --- | --- |
| Workshop/shop | Calmer instrumental groove for strategic planning |
| Normal gameplay | Steady electronic rhythm |
| Growing combos | Add compatible percussion, bass and musical layers |
| Circuit identity | Distinctive palette or musical motif per circuit |
| Boss | Signature opponent theme |
| Jackpot | Short, significant musical flourish |

Transitions should be smooth; avoid abrupt track switches for minor events. Layers should work together harmonically without obscuring important collisions or warning cues. Escalation should reflect gameplay significance. Original compositions or appropriately licensed assets only.

## Sound effects
| Event | Intended sound |
| --- | --- |
| Flipper activation | Short mechanical clack |
| Ball rolling | Subtle metallic roll |
| Wall collision | Light metallic tick |
| Bumper hit | Punchy mechanical pop |
| Launcher | Spring compression/release |
| Module activation | Distinct electronic signature |
| Combo | Harmonically compatible ascending notes |
| Jackpot | Layered arcade fanfare |
| Ball lost | Descending electronic cue |
| Purchase | Mechanical click |
| Placement | Magnetic snap |
| Rival defeated | Signature victory jingle |
| Rival ability | Recognizable warning/activation cue |

## Behavior and mix
- Add subtle pitch variation and impact-strength sensitivity for repeated collisions. Audio variation must not change gameplay RNG.
- Distinguish high-priority timing, warning and loss cues from decorative sounds.
- Avoid noise buildup in rapid hit chains and multiball; prioritize important cues and limit redundant simultaneous events.
- Use recognizable sonic identities for module types and opponent abilities.
- Provide separate music, mechanical, electronic and interface volume controls. Gameplay-critical information must also have a visual cue.
- Audio transitions and playback must never block game input or gameplay state transitions.

## Production questions
Audio engine/integration, synthesis versus recorded assets, licenses, musical BPM/key/loop lengths, circuit and boss themes, exact trigger thresholds, channel limits, browser audio startup and mute behavior, performance budgets and volume defaults remain open. Define these when preparing the audio implementation.

## Acceptance
Music layers transition cleanly in normal, combo and boss phases; mechanical and electronic events remain distinguishable during dense scoring; key information is understandable with audio off; volume settings work; no clipping or gameplay interference in representative stress tests.
