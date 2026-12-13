# Palmline

[Play Palmline](https://alexgames.am/entertainment/games/palmline/) in a WebGL 2 browser. Palmline Bay spans 150 mainland blocks, three islands and a six-lane coastal expressway. Start inside the bungalow on Sunset Row. Walk through the open doorway to the gold marker and press E for your coupe.

| Action | Keyboard and mouse |
| --- | --- |
| Move or drive | WASD, or arrow keys to move forward, back and turn |
| Look around | Click the scene to capture the mouse, then move it. Esc releases the mouse. On touchscreens, drag the scene. |
| Run or walk | Tap Run or press R to toggle. Hold Shift for a temporary sprint. |
| Jump | X or the Jump button; land before jumping again |
| Swim at Ocean Beach | Walk into the sea and use the movement keys |
| Dive or surface | E in deep water, or tap Dive or Surface |
| Enter, take or exit a vehicle | E near a car, or E at low speed when driving |
| Brake, reverse | Space, S |
| Drift | Steer and hold Space while moving at speed. Release to regain grip. |
| Enter a villa or business, collect money or service a car | E when prompted |
| Switch first and third person on foot or switch driving views | V |
| Switch between fists and the pistol | G |
| Punch or fire the pistol | Space, or click with the mouse captured |
| Horn | H |
| Map and route | M, then select a street. Use the plus and minus buttons to zoom around your location. |
| Start the next courier delivery | J |
| Sleep until morning | E near the bungalow bed at night, when clear of police |
| Preview day or night | T; time also advances automatically |
| Sound | F |
| Pause and help | P or Escape |

Lift the loose floorboards in the back-left corner of the starting bungalow with **E**, then press **E** again to hide or withdraw cash. Close the stash to replace the boards. Hidden money survives death and reloads. Bank savings remain available separately.

Home has **eight numbered parking bays**: three under the front canopy and five in the rear lot, marked **P** on the minimap. Paved drives on both sides of the house connect the street to the rear lot. Park fully inside a bay and press **E** to save the car's model, paint, fuel, damage and bay. All saved home cars return together in separate spaces after a reload. Use **E** at the front garage sign or the plaque on the house's rear wall to locate or collect a car. Occupied bays stay occupied; collecting another car uses a free space and never removes the cars already parked there. Older saves without bay numbers are assigned free spaces automatically. The collection holds eight cars, including dealership purchases. A car already out in the city gets a map marker instead of being duplicated. Coastline Motors sells Mercedes, Volkswagen, Lamborghini and Ferrari models. Traffic also includes Ford, Toyota and Range Rover labels. These are original procedural interpretations, not manufacturer-supplied replicas.

At Palm Mart, buy water, fruit, food, groceries and first aid. Holster the pistol to browse any store. Draw it at the counter to rob the grocery store, gun shop, barber or car dealership. Stay near the register until the payout completes. Each register pays once per city; alarms bring police. Bank robberies bring SWAT and air support.

The beach **J** stand rents a jet ski for $150 with no time limit. Ride beyond the buoys into the open ocean, get off with **E**, or return it slowly at the launch markers. Water follows the player beyond the original city boundaries. Cars can enter the sea; deep water floods the engine, slows the vehicle and sinks it. Press **E** to swim away.

## Playing with friends

Use the friends button, enter a name, and choose **Create a room**. Copy the invite link and give it to a friend. The friend opens it, enters their name and chooses **Join room**. Up to four players share traffic, pedestrians, doors, vehicles, damage and robberies. Each player has their own money and wanted level. One player can drive each vehicle at a time. The host simulates the world; guests send controls and receive snapshots, with local movement prediction.

Keep the host's game open. Menus pause that player's controls while the shared world continues. Sleeping is available in solo play. Leaving or losing the host returns guests to solo play with their latest money and collection. Rooms are temporary; there is no dedicated persistent server or host migration. Initial connection needs internet and the public [PeerJS signaling service](https://peerjs.com/client/getting-started). PeerJS 1.5.5 is vendored under its [MIT license](vendor/peerjs-LICENSE.txt), including its default STUN/TURN configuration. A connection failure is shown in the room panel without claiming the player has joined.

On a touchscreen use landscape mode. Drag the stick to walk or steer and drag the scene to look. Tap the camera to change views. On foot, tap **Pistol** or **Fists** to change modes, then **Fire** or **Punch**. The right-hand buttons also handle sprinting, entering cars and driving. Tap the radar for the map. Open the pause menu for a delivery or to return home when clear of police.

## Exploring Palmline Bay

Take High Street west to Coral Key or Market Street west to Luna Key. Lagoon Drive connects those two islands. Keep going west across either Harbor Bridge for Mirage Isle. Follow the curved waterfront road to Mirage Plaza and the container cranes at Port Azure. Press M or tap the radar to pick a street or a gas station. Blue **G** markers show Tide Gas locations across from the bungalow and on Luna Key.

Small gold dots mark villa doors. Try the villa beside your bungalow. Press **E** at the door, walk inside and use **E** at the desk to take the cash. You can loot a fallen pedestrian's wallet while they are down. Each desk or wallet pays once. House break-ins and stealing from houses bring police. Taking a wallet leaves your wanted level unchanged. Attacking the person still counts as a crime. The cash balance saves in this browser. A reload repopulates the city and its loot.

From Mirage Isle, take Azure Boulevard west to the Coastal Expressway. All six entrance lanes share the full visible road width. Paved bends at both ends join bridges back into the city; highway traffic follows these roads too. The mainland extends over two kilometres from North Point through the Skyline District to South Harbor. The northern skyscrapers reach roughly 158 metres. Distant traffic pauses outside the active area. The radar arrow always faces forward, while the full map shows your compass heading.

The map marks **B** for Union Bay Bank, **A** for Coastline Arms, **C** for Vice & Vine Barber, **M** for Palm Mart, and **D** for Coastline Motors. The bank and gun shop are across Sunset Row from the bungalow. The barber and market are farther east along Sunset Row; the dealership is one block west. Press **E** to open the door, walk inside and use **E** at the counter.

- The bank's separate ATM lets you deposit or withdraw $100, $500, or your full balance. Depositing money is legal. Savings survive death, arrest and reloads; hospital and arrest fees only take cash carried on you.
- Coastline Motors sells the Mercedes C-Class ($1,200), Volkswagen Golf GTI ($2,800), Lamborghini Huracan ($18,000) and Ferrari 812 ($26,000). Purchased cars appear in a clear delivery bay outside, with a map waypoint. Up to eight purchases save in this browser and return to those bays after a reload or return home.
- At the bank vault, starting a robbery triggers three wanted stars. Stay by the cash counter for five seconds to collect $2,400. Leaving interrupts the attempt. Each vault pays once until the page reloads. Two existing SWAT vans respond from city streets, and a helicopter takes off from its island base. Officers approach the bank entrance on foot. The helicopter tracks you outdoors and returns to base when the search ends.
- On foot, approach a gas station's cash till beside the pumps and use **E** to take $420. This triggers two wanted stars and each till pays once until reload. Vehicle service remains available between the pumps.
- Coastline Arms sells a pistol with ammunition, extra ammunition and body armor. Shots consume ammunition, and the shop can refill it. Armor absorbs part of police gunfire.
- The barber offers a cap, textured crop, buzz cut and swept hairstyle. Changes appear on your character.
- Palm Mart sells food and first aid to restore health.

Shop purchases deduct the displayed price. Buying requires enough cash and standing near the counter. The balance and haircut save in the browser.

## Driving and police

You own the coupe in the driveway and two supercars on Sunset Row. Turn left outside the bungalow for the gold **Lamborghini Huracan** or cross the street to the right for the blue **Ferrari 812**. Both have a gold **S** on the map. The Lamborghini launches faster and turns more sharply. The Ferrari has the higher top speed. Both also appear in traffic.

The city starts with nine civilian models, over 900 vehicles and 641 pedestrians, including shop staff. Approaching a vehicle in traffic can stop it. Look for **Pull driver out** to take it. The driver tumbles, gets back up and runs away.

Traffic lights and sidewalk lamp posts are solid on foot and in a vehicle. Pedestrians stop before cars and continue once the way is clear. Cars stop for blocked lanes and take turns at junctions. A collision transfers momentum to another car according to its mass. Ramming can push it forward. A glancing impact keeps more speed and slides along the surface. Driving directly into a solid wall stops the forward motion. You keep all your health and gain no stars from a vehicle crash. Moving traffic can still knock you down or kill you on foot.

Hold **Space** or the touch brake while turning at speed to drift. The back slides out and the tires leave marks. Impacts crumple the body near each contact point, with separate dents for separate hits. Scraped paint, folded panels, dimmed damaged lights, fragments, sound and suspension movement show the impact. Shots also mark and dent the panel they hit. Move the captured mouse or drag on a touchscreen to inspect your car. Hard front impacts and shots into the engine bay can cause smoke, loss of power and a stalled engine. Repairs restore the engine and panels. The collision simulation uses simplified rigid bodies. Driving consumes fuel, and drifting uses more. An empty tank limits your speed until you refuel. Stop between the pumps and press **E** or tap **Service** for fuel and repairs at the displayed price. Service costs at most your current balance. Press **E** again to exit.

Strong impacts can tear off the contacted bumper. Harder broad impacts can also release the hood or trunk lid, and severe side hits can remove the struck door. Detached panels retain the car's shape and paint, tumble, bounce and settle on the road. Light taps, repeated gentle bumps, bullets and glancing scrapes do not detach parts. Missing panels stay missing until repair; loose debris clears after 24 seconds. Service replaces missing parts as well as repairing dents.

Walking, running and sidestepping use acceleration and a stride that follows ground speed. The game starts in third person. In tight spots the camera moves closer to the character. Aim a drawn pistol at a nearby visible civilian to make them stop and raise open hands. Holster it or look away to let them lower their hands and resume. Walls and cars block this reaction; police do not surrender. Punches alternate hands. Contact is checked as the arm extends, so someone who moves away can avoid the hit. A punch causes a flinch and temporary cheek bruise. A second quick hit knocks the person down. A pistol hit is fatal to a pedestrian or officer, even during a temporary knockdown. The mark fades and the character stays down, including after you leave and come back. Returning home from the menu, being arrested, dying or reloading resets the population.

Taking cars, driving into pedestrians, attacking people and firing the pistol raise your wanted level. Twelve patrol cars and two SWAT vans start on city streets. Blue dots on the map show their positions. Responding units drive over with lights and sirens. Additional stars bring more units, up to seven at five stars. Stop in a car long enough and officers can arrest you. Once officers arrive and step out, their shots can hurt you if you are on foot. Get beyond the search radius until the stars clear. If arrested, you see **BUSTED** and pay up to $250. Running out of health shows **WASTED** and costs up to $150. Both return you to the bungalow. Pedestrians can recover from punches and traffic collisions.

The **WASTED** screen shows the cause and the amount paid. Besides police fire and traffic on foot, two dangers are on Ocean Beach at the east edge of the map. Orange dots mark bonfires. Step away to stop taking damage. Swim toward the buoys to dive. Watch the air percentage and surface before it reaches zero. Staying underwater with no air costs health until you drown. Swimming on the surface restores air.

Courier jobs pay $350. Eight destinations cycle in order. Cash, savings, purchased cars, supplies, haircut, time and delivery count save locally under `palmline-v1`. Reloading starts a fresh city at home. Villas, the bungalow and the five marked businesses have interiors. The remaining commercial buildings are scenery. Traffic, crowds, collisions and police use simplified game physics. Touch testing uses Chrome emulation.

## Graphics

One day lasts 20 real minutes. Dusk fades from 18:00 to 21:00 and dawn from 05:00 to 07:30. Sky, fog, sunlight, windows, streetlamps and headlights fade together. At night, use **E** near the bungalow bed to sleep until 08:00 and recover health. Sleeping requires no wanted stars. Press **T** to preview day or night with an eased visual transition.

The city uses a panoramic sky, physically based surfaces, clear-coated car paint, material relief, softer shadows, a live reflection pass for the road, lit shopfronts, individual window lights, moving surf, palm bark, tropical planting and tiled roofs. On slower devices the game reduces resolution, reduces the shadow map and turns off the extra reflection pass. This is an original browser game with simplified characters and physics.

## Development

Serve the repository root over HTTP, for example with `python -m http.server 8624 --bind 127.0.0.1`. Open `/entertainment/games/palmline/`. The game needs no install or build step. Serve the sibling Reef Rover folder too.

Run `node --test game.test.mjs crash.test.mjs navigation.test.mjs threat.test.mjs life.test.mjs wreckage.test.mjs lighting.test.mjs engine.test.mjs expansion.test.mjs multiplayer.test.mjs parking.test.mjs` in this folder. With Playwright and Chrome installed, run `node smoke.cjs`, `node smoke-parking.cjs` and `node smoke-network.cjs` against the local server. The parking smoke test runs twice in fresh browser contexts, checking access to the rear lot, all eight saved cars after reload, occupied bays, repeated collection and touch controls. Set `PLAYWRIGHT_MODULE` to a local Playwright module path if needed. `PALMLINE_URL` overrides the game URL and `PALMLINE_SHOTS` enables screenshot output. The tests use clean browser contexts and intercepted entry modules for frame control. They exercise keyboard, mouse, touch, persistence and a real WebRTC connection between two independent browser sessions.

## Art and code

- Original city, traffic, actors, delivery routes, police, interface and synthesized sounds. The personal coupe and [Three.js r180](../reef-rover/vendor/THREE-LICENSE.txt) are shared with [Reef Rover](../reef-rover/coupe.js) in this repository.
- The built-in imagegen tool supplied [faces](art/faces.webp), [clothing](art/cloth.webp), [materials](art/materials.webp), [decor](art/decor.webp), [foliage](art/foliage.webp), [facades](art/facades.webp), [shopfronts](art/shops.webp), [sky](art/horizon.webp), [coastal materials](art/coastal.webp) and [flowering shrubs](art/shrubs.webp). See the [prompt set](art/prompts.json). The portal thumbnail is a capture from the game.
- [Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) by Greg Zaal and Jarod Guest, Poly Haven, CC0. The older panorama is retained in the art folder.
