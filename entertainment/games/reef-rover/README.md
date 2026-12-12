# Reef Rover 3D

Serve the repository root with a static HTTP server and open `/entertainment/games/reef-rover/`. The game uses WebGL 2. All textures, photographs, fonts and sounds ship locally. A landscape phone, tablet or computer works.

- Walk with the stick, WASD or the arrow keys. Tap a room label to visit it. Use the left balcony beyond the aquarium for the stairs, and the right dock beyond the workshop for the submarine. Tap a couch to sit. Move to stand up.
- Nia and Kai sit with you on the couch during the day. They sleep in their own beds in the upper hall at 7 PM. Seagulls bank over the sand and the tide rolls past the dock.
- Walk through the workshop to the dock, or choose **Walk to dock** to follow a route from either floor. Next to the sub, choose **Sit in sub** or press E. The pilot sits on the hatch before setting off. Picking a destination or gear at home also waits for you to board.
- Start in the Atlantic. Move the stick up or down (W/S) to go forward or in reverse. Move it sideways (A/D) to turn. Hold **Rise** (Space) or **Down** (Shift) to change depth. You can steer and change depth together. Once you steer, the camera follows from behind. Release the controls to stop. Use Rise to clear rocks and coral. Steering cancels an automatic walk or approach.
- Tap an animal or coral, or press E to scan the highlighted one. A first scan pays full value. Other individuals of that species pay roughly half.
- Use Q to swim or board. Your air refills on boarding. Spare refills activate automatically when the tank empties, or choose **Take** on a refill to use it early. At zero oxygen you return home with your gear. The sun sets at 7 PM in game time. Sleep in the upstairs bedroom to start the next day.
- Tap **Take** next to a toy in **Bag → Toys**, then tap a fish and choose **Play**. Use **Catch** to automatically move within range and catch any fish or shark. Steer to cancel the approach. Your rod works from the sub and your hand net works within 3 m while swimming.
- Choose **Bag → Sack → Take** on a fish to cook it with friends, keep it in the aquarium or release it. Sharks can be kept or released. Gear, paint, toys, meals and sack contents have individual **Take** buttons.
- Tap the ocean name to travel to a dive site, cave entrance or wreck. Oceans and caves generate new terrain in every horizontal direction. Search along the seafloor. Treasure returns after sleep. Daily quests reset at local midnight.
- The browser stores one save under `reef-rover-v1`. Clearing site data removes this save. There is no account or cross-device sync.

## Checks

Run `node --test progress.test.mjs house.test.mjs ocean.test.mjs reef.test.mjs` with a current Node.js version. Serve the repository on localhost port 8203, install Playwright and Chrome, then run `node smoke.cjs`. Environment variables `PLAYWRIGHT_MODULE` and `REEF_URL` can override the module path and local game URL. The test supplies isolated browser data and adds inspection hooks to its intercepted local copy only.

## Credits and scope

- [Photographs and credits](credits.js) list the scientific name, attribution, license, observation and photo ID for every unmodified iNaturalist medium image. Each scan and index record links to the original, observer and license. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Species and habitat references include [FishBase](https://www.fishbase.se/), [Florida Museum](https://www.floridamuseum.ufl.edu/discover-fish/), [Corals of the World](https://www.coralsoftheworld.org/) and [NOAA Fisheries](https://www.fisheries.noaa.gov/species/elkhorn-coral). Sites contain selected local species. Habitat lists cover the game's sites. Weights are game estimates per fish or coral colony. Lifespans are approximate and can include reported maxima. Size, blinking, speech and friendly behavior are game effects.
- `art/fish.mp3` blends a shortened, sped-up [Atlantic cod recording by the NOAA Passive Acoustics Group](https://www.fisheries.noaa.gov/national/science-data/sounds-ocean-fish-and-invertebrates) with [Water Bubbles by erkanozan](https://memesoundboards.org/sound/water-bubbles-sound-effect/) (CC0). The same sound represents all fish voices.
- `art/dive.mp3` mixes shortened [water splash](https://freesound.org/s/9508/) and [underwater](https://freesound.org/s/173439/) recordings, CC0, via [Meme Soundboard](https://memesoundboards.org/sound/water-splash-sound-effect/).
- Original geometry, models, animations, footsteps and icons. Built-in imagegen scenery and [prompt set](art/production.json). The catalog thumbnail is a capture from the game.
- [Three.js](vendor/THREE-LICENSE.txt) and [Nunito](vendor/Nunito-LICENSE.txt).
