# Palmline

[Play Palmline](https://alexgames.am/entertainment/games/palmline/) in a WebGL 2 browser. The city spans 30 blocks, from Palm Heights to the beach. Start inside the bungalow on Sunset Row. Walk through the open doorway to the gold marker and press E for your coupe.

| Action | Keyboard and mouse |
| --- | --- |
| Move or drive | WASD, or arrow keys to move forward, back and turn |
| Look around | Drag the scene |
| Sprint | Hold Shift |
| Enter, take or exit a vehicle | E near a car, or E at low speed when driving |
| Brake, reverse | Space, S |
| Switch between driving views | V |
| Horn | H |
| Map and route | M, then select a street |
| Start the next courier delivery | J |
| Day or night | T |
| Sound | F |
| Pause and help | P or Escape |

On a touchscreen use landscape mode. Drag the stick to walk or steer and drag the scene to look. The right-hand buttons handle sprinting, entering cars and driving. Tap the radar for the map. Open the pause menu for a delivery or to return home when clear of police.

## Driving and police

Your personal car is free to drive. Seven civilian models have different acceleration and speed limits. Approaching a vehicle in traffic can stop it. Look for **Pull driver out** to take it. The driver tumbles, gets back up and runs away. The city starts with 84 moving vehicles, 91 parked vehicles including your own, and 120 pedestrians.

Taking cars, hitting pedestrians and crashing into traffic raise your wanted level. Additional stars bring more units, up to seven patrols at five stars. Officers get out to make arrests. Get beyond the search radius until the stars clear. If arrested, you see **BUSTED** and pay up to $250. Fatal crashes show **WASTED** and cost up to $150. Both return you to the bungalow. The game uses non-graphic collisions and pedestrians recover.

Courier jobs pay $350. Six destinations cycle in order. Cash and delivery count save locally under `palmline-v1`. Reloading starts a fresh city at home. The building interiors outside the bungalow are scenery. Traffic, crowds, collisions and police use simplified game physics. Touch testing uses Chrome emulation.

## Development

Serve the repository root over HTTP, for example with `python -m http.server 8624 --bind 127.0.0.1`. Open `/entertainment/games/palmline/`. The game needs no install or build step. Serve the sibling Reef Rover folder too.

Run `node --test game.test.mjs` in this folder. With Playwright and Chrome installed, run `node smoke.cjs` against the local server. Set `PLAYWRIGHT_MODULE` to a local Playwright module path if needed. `PALMLINE_URL` overrides the game URL and `PALMLINE_SHOTS` enables screenshot output. The test uses a clean browser context, intercepts the entry module for frame control and places actors near specific events. It exercises keyboard, mouse and emulated touch inputs.

## Art and code

- Original city, traffic, actors, delivery routes, police, interface and synthesized sounds. The personal coupe and [Three.js r180](../reef-rover/vendor/THREE-LICENSE.txt) are shared with [Reef Rover](../reef-rover/coupe.js) in this repository.
- The built-in imagegen tool supplied [materials](art/materials.webp), [decor](art/decor.webp), [foliage](art/foliage.webp), [facades](art/facades.webp) and [shopfronts](art/shops.webp). See the [prompt set](art/prompts.json). The portal thumbnail is a capture from the game.
- [Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) by Greg Zaal and Jarod Guest, Poly Haven, CC0. The game uses a resized WebP version of the tone-mapped panorama.
