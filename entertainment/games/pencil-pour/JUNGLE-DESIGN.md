# Jungle art direction

Keep the chosen B layout and the 2D interaction. Turn the technical workshop into a lush jungle clearing: a monkey tips a coconut at each water source, and an upward-facing cheetah mouth is the collection target.

Reference lock: Komoot's field-journal direction informs natural imagery, warm readable panels and green primary actions. Duolingo informs expressive animal characters, rounded controls and a distinct lower edge on the main action. Keep the game's compact HUD and persistent Pencil Shop button. Do not copy either brand's fonts, characters, exact palette or marketing layouts.

Tokens: deep forest #153c2b for the outer frame and headings; warm paper #f7f3e7 for the HUD; fern #317346 for actions; amber #efbb55 for rewards; water #bce8eb. Use Segoe UI/system sans, 12px control corners, visible keyboard focus and a quiet central drawing area. The scene uses generated painted assets; collision objects and the liquid surface remain native canvas graphics.

Preserve saved progress, rewards, prices and sequential level locks. Scene padding leaves space for both animals without changing any physics coordinates. Pointer coordinates and the liquid field must share the same scene transform. Obstacles must visually match their collision bounds, and the mouth opening must match the target width.

Artwork is generated with the built-in image generation tool; prompts and local asset names are recorded in assets/art-prompts.json.

Final artwork: `assets/jungle.png`, `assets/monkey.png`, and `assets/cheetah-head.png`. The portal uses `thumb.webp`, a canvas composition of the same artwork; `thumb.svg` is the leaf-and-water favicon. The monkey's coconut lip and both cheetah lip tips anchor to the unchanged physics world. The cheetah sprite scales with the target width, including narrow challenge levels.

The easier rules use a 55% normal target, 205–245px openings, a 132px mouth, at least 12 strokes and ten times the reference route's ink. Water loses sideways momentum sooner after leaving a ramp. Every twentieth level retains a 70% challenge with three turns and narrower openings. Level 1 takes a single ramp.

Twelve shuffled route families plus the twentieth-level challenge generate different source locations, branch heights, opening widths, forks, islands and cheetah positions. Neighbouring levels use different route families. Players may start anywhere in the open scene, including its upper and lower margins. An exact segment-versus-rectangle check keeps pencil strokes out of branches even during fast pointer movement.

December update reference lock: preserve this jungle scene, system font, paper panels and green actions. Komoot's compact secondary controls inform the music toggle; Duolingo's tactile buttons inform the drawing toolbar. Use the existing colors and 10px button corners. Keep artwork intact and animate the tongue with a small canvas shape aligned to the painted mouth.

| Decision | Source | Purpose |
| --- | --- | --- |
| Undo, Reset and Release water above the mobile canvas | User request; existing focus controls | Keep drawing tools reachable with 44px touch targets |
| Tongue laps only as water is collected | User request; Refero motion feedback guidance | Show successful drinking, with a still pose for reduced motion |
| Original upbeat focus music and separate pouring sounds, each with a remembered toggle | User request; MDN Web Audio best practices | Begin after interaction and pause while the page is hidden |
| Translucent ivory coconut water, shallow puddles and pressure around small bumps | User request | Make water spread and overflow instead of forming an overlapping ball |

Validation: 128 procedural physics cases, 256 imperfect drawings, 10,000 distinct generated layouts, progression and shop checks, and the Chrome browser flow passed. Browser coverage includes free starting positions, branch drawing exclusion, mouse/touch drawing, fullscreen controls, winning and retrying, strict unlocks, menu pause, save restoration, purchases, the mobile shop and layout overflow.

The December update adds pressure between nearby slow droplets, including layers resting on other water. A short obstacle can hold a shallow pool until it overflows. A completed pour ends after delivery settles even when a few drops remain in that pool. The liquid renderer smooths a single density surface, flattens resting water along its support, excludes solid branches and pencil strokes, and adds subtle ivory tint, refraction and highlights. The tongue follows actual collection, pauses with the simulation, and uses a still pose with reduced motion. Audio is an original 80-second focus loop plus a recorded kitchen tap filling a cup. The water-only section replaces the synthesized rushing noise and pitched bubbles. Its source, CC0 license and trimming details are recorded in `assets/audio-sources.json`. Music and water sounds have separate saved switches and stop while the page is hidden.

Additional checks cover small bumps and reversed strokes, a separate upright obstacle, shallow pooling without leaking through a solid bowl, prompt settled victories, real music and pouring audio output, mute persistence, background suspension, both cheetah orientations, reduced motion, and top drawing controls in mobile portrait, landscape and fullscreen.

Level 2 flow correction: water that stays within a small area builds more pressure to spill out of hand-drawn bends. Free-flowing water keeps its gentler pressure response. Completion now watches each stream's movement between openings, including its spread and delivery. A settled closed pocket offers Edit route promptly, while a pause in collection no longer freezes another stream that is still moving. Closed pencil walls continue to retain water.

`flow.test.cjs` covers both level 2 sources, reversed freehand strokes, the rough route that previously trapped over half the water, a deliberately trapped half-pour, delayed collection and conservation. `flow.browser.test.cjs` draws real mouse and touch routes through level 2, checks the trapped-water message and edit/reset/retry flow, and continues into level 3 on mobile.
