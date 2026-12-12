# Palmline

[Play Palmline](https://alexgames.am/entertainment/games/palmline/) in a WebGL 2 browser. Palmline Bay spans 30 mainland blocks and three islands. Start inside the bungalow on Sunset Row. Walk through the open doorway to the gold marker and press E for your coupe.

| Action | Keyboard and mouse |
| --- | --- |
| Move or drive | WASD, or arrow keys to move forward, back and turn |
| Look around | Drag the scene |
| Run or walk | Tap Run or press R to toggle. Hold Shift for a temporary sprint. |
| Swim at Ocean Beach | Walk into the sea and use the movement keys |
| Dive or surface | E in deep water, or tap Dive or Surface |
| Enter, take or exit a vehicle | E near a car, or E at low speed when driving |
| Brake, reverse | Space, S |
| Drift | Steer and hold Space while moving at speed. Release to regain grip. |
| Enter a villa, collect money or service a car | E when prompted |
| Switch first and third person on foot or switch driving views | V |
| Switch between fists and the pistol | G |
| Punch or fire the pistol | Space, or click the scene with the pistol selected |
| Horn | H |
| Map and route | M, then select a street |
| Start the next courier delivery | J |
| Day or night | T |
| Sound | F |
| Pause and help | P or Escape |

On a touchscreen use landscape mode. Drag the stick to walk or steer and drag the scene to look. Tap the camera to change views. On foot, tap **Pistol** or **Fists** to change modes, then **Fire** or **Punch**. The right-hand buttons also handle sprinting, entering cars and driving. Tap the radar for the map. Open the pause menu for a delivery or to return home when clear of police.

## Exploring Palmline Bay

Take High Street west to Coral Key or Market Street west to Luna Key. Lagoon Drive connects those two islands. Keep going west across either Harbor Bridge for Mirage Isle. Follow the curved waterfront road to Mirage Plaza and the container cranes at Port Azure. Press M or tap the radar to pick a street or a gas station. Blue **G** markers show Tide Gas locations across from the bungalow and on Luna Key.

Small gold dots mark villa doors. Try the villa beside your bungalow. Press **E** at the door, walk inside and use **E** at the desk to take the cash. You can loot a fallen pedestrian's wallet while they are down. Each desk or wallet pays once. Break-ins and looting bring police. The cash balance saves in this browser. A reload repopulates the city and its loot.

## Driving and police

You own the coupe in the driveway and two supercars on Sunset Row. Turn left outside the bungalow for the gold **Solara R** or cross the street to the right for the blue **Tempest V12**. Both have a gold **S** on the map. The Solara launches faster and turns more sharply. The Tempest has the higher top speed. Both also appear in traffic.

The city starts with nine civilian models, 106 moving vehicles, 91 parked vehicles and 156 pedestrians. Approaching a vehicle in traffic can stop it. Look for **Pull driver out** to take it. The driver tumbles, gets back up and runs away.

Cars stop for blocked lanes and take turns at junctions. Crashing into walls, traffic or police cars still slows you down and shakes the camera. You keep all your health and gain no stars from a vehicle crash. Moving traffic can still knock you down or kill you on foot.

Hold **Space** or the touch brake while turning at speed to drift. The back slides out and the tires leave marks. Hard impacts crumple the panels on the cars involved. Drag to look around your car and inspect the damage. Dents are cosmetic. Driving consumes fuel, and drifting uses more. An empty tank limits your speed until you refuel. Stop between the pumps and press **E** or tap **Service** for fuel and repairs at the displayed price. Service costs at most your current balance. Press **E** again to exit.

Walking, running and sidestepping use acceleration and a stride that follows ground speed. The game starts in third person. In tight spots the camera moves closer to the character. Punches alternate hands. Contact is checked as the arm extends, so someone who moves away can avoid the hit. A punch causes a flinch and temporary cheek bruise. A second quick hit knocks the person down. A pistol hit is fatal to a pedestrian or officer, even during a temporary knockdown. The mark fades and the character stays down, including after you leave and come back. Returning home from the menu, being arrested, dying or reloading resets the population.

Taking cars, driving into pedestrians, attacking people and firing the pistol raise your wanted level. Fourteen patrol cars start on city streets. Blue dots on the map show their positions. Responding units drive over with lights and sirens. Additional stars bring more units, up to seven at five stars. Stop in a car long enough and officers can arrest you. Once officers arrive and step out, their shots can hurt you if you?re on foot. Get beyond the search radius until the stars clear. If arrested, you see **BUSTED** and pay up to $250. Running out of health shows **WASTED** and costs up to $150. Both return you to the bungalow. Pedestrians can recover from punches and traffic collisions.

The **WASTED** screen shows the cause and the amount paid. Besides police fire and traffic on foot, two dangers are on Ocean Beach at the east edge of the map. Orange dots mark bonfires. Step away to stop taking damage. Swim toward the buoys to dive. Watch the air percentage and surface before it reaches zero. Staying underwater with no air costs health until you drown. Swimming on the surface restores air.

Courier jobs pay $350. Eight destinations cycle in order. Cash and delivery count save locally under `palmline-v1`. Reloading starts a fresh city at home. Villas and the bungalow have interiors. Commercial buildings are scenery. Traffic, crowds, collisions and police use simplified game physics. Touch testing uses Chrome emulation.

## Graphics

Press **T** to switch between sunset and night. The city uses a panoramic sky, a live reflection pass for the road, lit shopfronts, individual window lights, moving surf, palm bark, tropical planting and tiled roofs. On slower devices the game reduces resolution and turns off the extra reflection pass. Shadows and the day and night lighting remain active.

## Development

Serve the repository root over HTTP, for example with `python -m http.server 8624 --bind 127.0.0.1`. Open `/entertainment/games/palmline/`. The game needs no install or build step. Serve the sibling Reef Rover folder too.

Run `node --test game.test.mjs` in this folder. With Playwright and Chrome installed, run `node smoke.cjs` against the local server. Set `PLAYWRIGHT_MODULE` to a local Playwright module path if needed. `PALMLINE_URL` overrides the game URL and `PALMLINE_SHOTS` enables screenshot output. The test uses a clean browser context, intercepts the entry module for frame control and places actors near specific events. It exercises keyboard, mouse and emulated touch inputs.

## Art and code

- Original city, traffic, actors, delivery routes, police, interface and synthesized sounds. The personal coupe and [Three.js r180](../reef-rover/vendor/THREE-LICENSE.txt) are shared with [Reef Rover](../reef-rover/coupe.js) in this repository.
- The built-in imagegen tool supplied [faces](art/faces.webp), [clothing](art/cloth.webp), [materials](art/materials.webp), [decor](art/decor.webp), [foliage](art/foliage.webp), [facades](art/facades.webp), [shopfronts](art/shops.webp), [sky](art/horizon.webp), [coastal materials](art/coastal.webp) and [flowering shrubs](art/shrubs.webp). See the [prompt set](art/prompts.json). The portal thumbnail is a capture from the game.
- [Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) by Greg Zaal and Jarod Guest, Poly Haven, CC0. The older panorama is retained in the art folder.
