# NodeNG — 2D Vehicle Physics Sandbox

NodeNG is an original browser-based, side-view 2D vehicle physics sandbox inspired by the vehicle simulation genre. It is an independent project and does not use BeamNG.drive code or assets.

## Play online
https://bready645.github.io/NodeNG/

## Run locally
Serve the repository root with a static server such as VS Code Live Server. The game is built with HTML Canvas and vanilla JavaScript; no build step or external 3D engine is required.

## Current build: 0.3.0 — 2D conversion
- Side-view driving sandbox with a long test facility.
- Original coupe, utility pickup and rally vehicle selections.
- Independent rotating wheels and visible suspension.
- Acceleration, reverse, braking, handbrake and steering.
- Springy chassis-node and beam structure groundwork.
- Impact damage with visual body deformation.
- Ramps, hills, barrels, barriers and crates.
- Paint, wheel-size and suspension tuning.
- Slow motion, damage toggle, reset and flip controls.
- Responsive HUD and performance counter.

## Controls
| Key | Action |
|---|---|
| A / D or Left / Right | Drive and steer |
| S / Down | Brake / reverse |
| Space | Handbrake |
| R | Reset vehicle |
| F | Flip vehicle |
| H | Hide / show interface |
| + / - | Zoom |

## Development notes
This is an early custom physics prototype, not a production-grade vehicle simulator. The current 2D build establishes the new side-view presentation and driving loop. Next priorities include a more complete constraint-based soft-body solver, more accurate tire contact and suspension forces, improved collision response, detachable parts, vehicle configuration and performance testing across browsers.
