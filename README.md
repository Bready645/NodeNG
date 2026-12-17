# NodeNG — 2D Vehicle Physics Sandbox

NodeNG is an original browser-based, side-view **2D** vehicle physics sandbox. It is an independent project and does not use BeamNG.drive code or assets.

## Play online
https://bready645.github.io/NodeNG/

## Run locally
Serve the repository root with VS Code Live Server or another static web server. The game uses HTML Canvas 2D and vanilla JavaScript. No build step or 3D engine is required.

## Rebuild 1.0
- Entirely 2D side-view world and vehicle rendering.
- Three original vehicle configurations: coupe, utility and rally.
- Driving, reverse, braking, handbrake and steering.
- A 2D chassis node-and-beam structure foundation.
- Rotating wheels and visible suspension.
- Impact damage and visual chassis deformation.
- Hills, ramps, barrels, barriers and crates.
- Garage with vehicle selection, paint, wheel-size and suspension tuning.
- Quick menu, repair, reset, flip and slow motion.
- Responsive interface and fixed-step physics updates.

## Controls
- A / D or Left / Right: drive
- S or Down: brake / reverse
- Space: handbrake
- R: reset vehicle
- F: flip upright
- G: garage
- Q: quick menu
- Escape: close menus

## Technical
- Rendering: Canvas 2D
- Simulation: custom fixed-step JavaScript
- No external 3D engine or model downloads
- Automated syntax check: `npm run check`
