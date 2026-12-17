# NodeNG — 2D Vehicle Simulator

NodeNG is an original browser-based side-view **2D vehicle simulator** inspired by the vehicle-simulation genre. It does not use BeamNG.drive code, assets, models, or branding.

Play: https://bready645.github.io/NodeNG/

## Systems in this rebuild
1. Vehicle physics: custom fixed-step simulation, drive/brake/reverse, gears, RPM, traction, wheel rotation, suspension tuning and multiple drivetrain configurations.
2. Deformation foundation: chassis nodes and beams, collision damage, beam breakage, damage affecting traction, repair and reset.
3. Environments: Grid Test Center, Green Valley and Desert Run, with slopes, jumps and obstacles.
4. Garage: four vehicles, paint, wheel-size and suspension tuning, specifications and spawning.
5. Interface: main menu, garage, map selector, settings, quick menu, driving HUD and keyboard controls.
6. Technology: HTML/CSS/vanilla JavaScript, Canvas 2D renderer, custom fixed-step physics and no 3D engine.

## Controls
- A / D or Left / Right: accelerate / steer input
- S or Down: brake
- Space: handbrake
- R: reset vehicle
- F: flip vehicle
- G: garage
- M: map selector
- Q: quick menu
- Escape: close overlays

## Run locally
Serve this folder with a static web server (for example VS Code Live Server). No build step is required.
