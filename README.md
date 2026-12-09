# NodeNG

**NodeNG** is an original browser-based 3D vehicle sandbox inspired by the vehicle simulation genre. It is an independent project and does not use BeamNG.drive code or assets.

## Play online

GitHub Pages: https://bready645.github.io/NodeNG/

The site is deployed from the `main` branch and repository root. It is a static web app; no server installation is required to play the current prototype.

## Run locally

Use a local static server, such as the Live Server extension in VS Code, and open the local address it provides. The app loads Three.js from jsDelivr, so an internet connection is required.

## Current prototype

- 3D test environment with roads, buildings, trees and distant hills.
- Three selectable vehicle presets.
- Keyboard driving, steering, handbrake and reset.
- Follow camera and free-camera mode.
- Vehicle paint, wheel-size and suspension-height controls.
- Basic building collision response and early visual body deformation.
- World overview map and live speed/FPS display.
- Fixed-step 60 Hz vehicle update.
- Instanced environment geometry to reduce draw calls.
- Reduced pixel ratio and disabled real-time shadows for better browser performance.
- Responsive controls for smaller screens.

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
| Free camera: Ctrl | Move down |

## Roadmap

1. Replace prototype vehicle movement with a more complete vehicle physics simulation.
2. Build a true node-and-spring soft-body chassis with visible deformation and damage.
3. Improve suspension, tires, wheel contact, grip and collision handling.
4. Add a larger streamed world with varied terrain, roads and points of interest.
5. Expand vehicle spawning, tuning, parts and paint customization.
6. Add save/load, graphics settings and accessibility options.
7. Design multiplayer after the single-player simulation is stable.

## Technical notes

The current vehicle is still an early prototype: its body deformation is visual, the wheels do not yet have full independent suspension physics, and collisions are simplified. The instanced environment and fixed-step update improve the foundation, but performance will vary by device and browser. This is not yet a physically accurate soft-body simulation.
