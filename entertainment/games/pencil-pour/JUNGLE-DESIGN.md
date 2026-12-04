# Jungle art direction

Keep the chosen B layout and the 2D interaction. Turn the technical workshop into a lush jungle clearing: a monkey tips a coconut at each water source, and an upward-facing cheetah mouth is the collection target.

Reference lock: Komoot's field-journal direction informs natural imagery, warm readable panels and green primary actions. Duolingo informs expressive animal characters, rounded controls and a distinct lower edge on the main action. Keep the game's compact HUD and persistent Pencil Shop button. Do not copy either brand's fonts, characters, exact palette or marketing layouts.

Tokens: deep forest #153c2b for the outer frame and headings; warm paper #f7f3e7 for the HUD; fern #317346 for actions; amber #efbb55 for rewards; water #bce8eb. Use Segoe UI/system sans, 12px control corners, visible keyboard focus and a quiet central drawing area. The scene uses generated painted assets; collision objects and the liquid surface remain native canvas graphics.

Preserve saved progress, rewards, prices and sequential level locks. Scene padding leaves space for both animals without changing any physics coordinates. Pointer coordinates and the liquid field must share the same scene transform. Obstacles must visually match their collision bounds, and the mouth opening must match the target width.

Artwork is generated with the built-in image generation tool; prompts and local asset names are recorded in assets/art-prompts.json.

Final artwork: `assets/jungle.png`, `assets/monkey.png`, and `assets/cheetah-head.png`. The portal uses `thumb.webp`, a canvas composition of the same artwork; `thumb.svg` is the leaf-and-water favicon. The monkey's coconut lip and both cheetah lip tips anchor to the unchanged physics world. The cheetah sprite scales with the target width, including narrow challenge levels.

The easier rules use a 55% normal target, 205–245px openings, a 132px mouth, at least 12 strokes and ten times the reference route's ink. Water loses sideways momentum sooner after leaving a ramp. Every twentieth level retains a 70% challenge with three turns and narrower openings. Level 1 takes a single ramp.

Twelve shuffled route families plus the twentieth-level challenge generate different source locations, branch heights, opening widths, forks, islands and cheetah positions. Neighbouring levels use different route families. Players may start anywhere in the open scene, including its upper and lower margins. An exact segment-versus-rectangle check keeps pencil strokes out of branches even during fast pointer movement.

Validation: 128 procedural physics cases, 256 imperfect drawings, 10,000 distinct generated layouts, progression and shop checks, and the Chrome browser flow passed. Browser coverage includes free starting positions, branch drawing exclusion, mouse/touch drawing, fullscreen controls, winning and retrying, strict unlocks, menu pause, save restoration, purchases, the mobile shop and layout overflow.
