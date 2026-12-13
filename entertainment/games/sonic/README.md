# Super Sonic Runner 3D

[Play on Alex Games](https://alexgames.am/entertainment/games/sonic/).

Run through 15 zones and four boss fights from a side camera, with Sonic running left to right. Sonic changes between three lanes, jumps over hazards and curls into a ball to break through them. Each obstacle leaves two lanes open. The first zone has three hazards. Later courses have up to six, at least 33 metres apart with clear loop sections. Normal speed starts at 12 metres per second. Spinning adds 7 metres per second for a 19 m/s opening dash; combined boosts are capped at 24.

The road climbs rolling hills and follows full vertical loops. Sonic automatically curls up and follows the inner loop surface, then resumes normal running and jumping on the exit. Later courses have two loops. Items follow the same curved route as the player. The camera is about 10% wider and lowers its angle around loops to keep Sonic visible. Near islands scroll faster than distant islands; both layers follow actual travel and stop when the game is paused.

The bosses are Egg Wrecker, Egg Drillster, Metal Sonic and Death Egg Robot. Each has a distinct procedural 3D model, animation and projectile: a wrecking ball, drill, energy shot or spiked fist. Their health doubles in order: 40, 80, 160 and 320. Visual references are documented in [art credits](art/CREDITS.md).

Rings appear in short trails of two or three, with three above each obstacle. Power-ups appear every other obstacle section, giving one to three per course. This is about half the previous rings and power-ups.

| Action | Keyboard or pointer |
| --- | --- |
| Change lane | Left and right arrows, or swipe sideways |
| Jump | Space, W, up arrow, click or tap the track |
| Spin dash | S or down arrow, or swipe down |
| Shoot | Hold A or X |
| Pause | P, Escape or the pause button |

Phones have dedicated buttons, including holding Shoot. Turning the phone keeps the current run. Leaving the tab pauses the game. Retry starts the current zone again with fresh hearts. Collected rings are saved immediately and can buy skins in the shop. The six shots are free.

The original `sonicCoins`, `sonicOwnedSkins`, `sonicEquippedSkin` and `sonicEquippedWeapon` browser saves carry over. Settings and purchases stay in this browser. If browser storage is disabled, play and purchases still work for the current session.

The new 3D character uses a jointed model with independent running, jumping and rolling poses. A spin dash has fast rotation, shoe highlights and short blue speed trails. The scene uses photographic grass and cliff materials, normal maps, a daylight HDR sky, physically based character materials, sunlight shadows, curved foliage and textured cliff tops. Displaced waves and broken shoreline foam animate the ocean; water reflections approximate the sky and sun. Background cliffs are placed using their full geometry bounds so they stay beyond the road edges. The side camera keeps space ahead of Sonic; cliffs and tall palms on the camera's side are hidden during play to keep the road visible. Sonic and the flowers keep a stylized shape. Each zone uses a different route or lighting palette.

Rendering and gameplay are separate. `runner.js` advances movement and collisions in fixed steps at 60 Hz. `route.js` defines shared hill, loop and placement coordinates. `track.js` builds the road, and `bosses.js` builds the boss models. `hero.js`, `world.js`, `terrain.js`, `geometry.js`, `surfaces.js` and `render.js` render the scene. `game.js` handles controls, menus, saves and the one animation loop. `sound.js` generates music and effects after interaction. Assets load from this repository.

Run from the repository root with Node.js and a static server.

```powershell
node --test entertainment/games/sonic/runner.test.mjs entertainment/games/sonic/terrain.test.mjs entertainment/games/sonic/route.test.mjs
python -m http.server 8000
```

With the server running, use a second terminal and a Playwright installation with Chromium.

```powershell
node entertainment/games/sonic/smoke.cjs
```

The browser smoke test covers the actual controls, jumping, spin recovery, sound and mute, pause, game over, retry, a complete 15-zone campaign, shop purchases, migration of existing saves, reloads, touch input and rotation. It also checks parallax motion and pause, visibility through every quarter of a loop, and all four bosses' camera framing. Test inspection hooks are added only to intercepted browser scripts. Mobile coverage uses browser emulation.

`PLAYWRIGHT_MODULE` can point to an existing Playwright installation. `CHROME_EXECUTABLE` can select an installed Chromium browser. `SONIC_URL` overrides the game URL. `SONIC_ARTIFACTS` enables screenshots to a chosen directory.

The renderer, HDR loader, Nunito font and daylight HDR are shared with the Reef Rover folder. Their licenses remain in [vendor](../reef-rover/vendor/THREE-LICENSE.txt), [font credits](../reef-rover/vendor/Nunito-LICENSE.txt) and [daylight credits](../reef-rover/art/surfaces/CREDITS.md). Keep those shared files when copying the game. New surface sources and file hashes are in [art credits](art/CREDITS.md).

The character was sculpted using the existing `sonic.svg` drawing as a reference. Title lettering, island geometry, animation, music and sound effects were created for this rebuild. The catalog thumbnail is captured from the actual game.
