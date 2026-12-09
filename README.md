# NodeNG

**NodeNG** is an original browser-based 3D vehicle sandbox inspired by the vehicle simulation genre. It is an independent project and does not use BeamNG.drive code or assets.

## Run it

The project is a static web app using Three.js from a CDN.

- Open the repository with a static server (for example, VS Code Live Server).
- Or enable GitHub Pages from **Settings → Pages**, selecting the `main` branch and `/(root)`.
- Open the published page in a modern desktop browser. An internet connection is required for the Three.js CDN module.

## Current prototype

- 3D test environment with roads, buildings, trees and distant hills.
- Three selectable vehicle presets.
- Keyboard driving, steering, handbrake and reset.
- Follow camera and free-camera mode.
- Vehicle paint, wheel-size and suspension-height controls.
- Basic collision response and early visual body deformation.
- World overview map and live speed/FPS display.
- Capped device pixel ratio and low-detail environment geometry for browser performance.

## Controls

| Key | Action |
|---|---|
| W / S | Accelerate / reverse |
| A / D | Steer |
| Space | Handbrake |
| R | Reset vehicle |
| V | Toggle free camera |
| M | Toggle world map |
| Free camera: mouse drag | Look around |
| Free camera: Shift | Move faster |

## Roadmap

1. Replace prototype vehicle movement with a fixed-step vehicle physics simulation.
2. Build a true node-and-spring soft-body chassis with visible deformation and damage.
3. Improve suspension, tires, wheel contact, grip and collision handling.
4. Add a larger streamed world with varied terrain, roads and points of interest.
5. Expand vehicle spawning, tuning, parts and paint customization.
6. Add save/load, performance settings and accessibility options.
7. Design an authoritative multiplayer architecture after the single-player simulation is stable.

## Technical direction

The first prototype keeps the world lightweight and uses a small number of reusable meshes. The current deformation and suspension controls are visual prototypes, not a physically accurate soft-body solver. Multiplayer and a full node-based physics model are future milestones.
