# NodeNG

**NodeNG** is an original browser-based 3D vehicle sandbox inspired by the vehicle simulation genre. It is an independent project and does not use BeamNG.drive code or assets.

## Play online

https://bready645.github.io/NodeNG/

## Run locally

Serve the repository root with a static server such as VS Code Live Server. The game imports Three.js from jsDelivr, so an internet connection is required.

## Physics preview 0.2.0

This update replaces the old kinematic car movement with an experimental node-and-beam vehicle prototype:

- Eight chassis particles connected by structural beams and diagonal braces.
- Four independent wheel particles connected to the chassis by separate suspension links.
- A fixed 120 Hz physics step with Verlet-style particle integration.
- Basic tire grip, lateral slip reduction, rolling resistance and drive/braking forces.
- Front wheel steering around the vertical axis, wheel rotation around the axle, and wheel positions following their own suspension particles.
- A simple automatic multi-ratio gearbox and engine RPM estimate.
- Structural beam strain and break thresholds.
- Breakaway hood and bumpers for prototype component detachment.
- Heightfield terrain groundwork: severe chassis impacts can leave small dents in the ground mesh.
- Vehicle paint, wheel-size and suspension-height tuning.
- Free camera, world map, speed, gear and RPM HUD.
- Instanced scenery and reduced pixel ratio to help browser performance.

## Controls

| Key | Action |
|---|---|
| W / S | Accelerate / reverse |
| A / D | Steer |
| Space | Brake |
| R | Reset vehicle |
| V | Toggle free camera |
| M | Toggle world map |
| Free camera: mouse drag | Look around |
| Free camera: Shift | Move faster |
| Free camera: Ctrl | Move down |

## Important prototype limitations

This is an early custom physics implementation, not a production-grade vehicle simulator. The chassis uses a small number of particles and beams, tire forces are simplified, collision handling is approximate, and the gearbox is a basic automatic model. Detachable parts and terrain dents are early demonstrations. The next steps are improved collision geometry, stable suspension tuning, tire contact modelling, component constraints, and profiling across browsers and devices.
