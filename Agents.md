## Process lifecycle

- Run long-lived servers and watchers in a persistent session such as tmux.
- Do not background them in bounded commands without explicit detachment and cleanup.
- After a timeout, inspect the process and endpoint before retrying or claiming failure.

## Linux browser and WebGPU capture

- Use the preinstalled `playwright-cli` executable from Actions or SSH.
- Use its headed Chromium, persistent Xvfb display, and SwiftShader configuration.
- Run `playwright-cli open http://localhost:3002` for the Pascal development server.
- Load a saved scene. Wait for actual geometry and the active WebGPU renderer.
- Run `playwright-cli screenshot --filename=screenshots/linux.png` after creating the output directory.
- Inspect the image. Reject loading screens, empty grids, and blank canvases.
- Report SwiftShader as CPU software rendering. Do not claim GPU hardware acceleration.
- Inspect `$HOME/.local/share/omgithub-playwright/linux.json` for launch settings.
- Use `playwright-cli --help` for commands and named sessions. Pass configuration only to `open`.

## Mobile browser games

- Support Android and iOS phones and tablets with responsive layouts and usable touch controls.
- Keep gameplay and controls visible within safe areas and avoid browser gesture conflicts.
- Add tilt controls only when appropriate; offer touch alternatives and request iOS motion permission from a user gesture when needed.
- Follow explicit device and control requirements in the user request.

## Cat World: future Android game packaging

- Treat Cat World as an existing game running in a web runtime, not a generic website. Preserve its original gameplay, visual identity, top-down pixel-art world, simulation, genetics, cat behavior, and all existing features.
- Keep the browser/OMGithub build working as the current development and preview target.
- Where practical, decouple game rules, simulation, state, rendering, and UI from browser-only APIs using small platform adapters.
- Support Android and iOS phones and tablets with responsive layouts, touch-first interaction, safe areas, no hover-only actions, and continued desktop usability.
- Keep save/load reliable and centralized behind an adapter so a future Android wrapper can use native or local storage. Do not silently invalidate existing saves; include migration/version handling.
- Keep assets and imports compatible with packaged apps: use relative paths and avoid dev-server-only URLs. Identify remote dependencies that prevent offline startup.
- Do not assume Capacitor, Cordova, PWA, Trusted Web Activity, or a native rewrite is automatically right. Inspect the current code and recommend the least disruptive packaging route.
- Do not add Android build files, change frameworks, install packaging dependencies, or produce APK/AAB files until explicitly requested.
- If asked to prepare/package Android, report required changes, tools, Android SDK/JDK/Gradle, app identifier, permissions, offline behavior, signing, and output type (APK vs AAB). Never claim an APK was built unless it was produced and verified.
- Any Android packaging must coexist with OMGithub; do not replace OMGithub deployment with GitHub Pages.

## Cat World: gameplay, breeding, growth, breeds, and achievements

- Work on the existing Cat World project in this branch. Preserve its current game, architecture, art direction, saves, and OMGithub workflow. Do not replace it with a new game or unrelated prototype.
- Before editing, inspect the current implementation and data flow, especially `js/config.js`, `js/state.js`, `js/genetics.js`, `js/systems.js`, `js/cat-actions.js`, `js/cat-core.js`, `js/render.js`, `js/sprites-cat.js`, and `js/ui.js`. Adapt to the actual code.
- Integrate the following as gameplay systems, using the existing simulation clock and centralized configurable values.

### Female heat behavior

- Female cats without dependent kittens enter heat on an individual recurring cycle every two in-game days, unless another explicit game rule temporarily makes that cat ineligible. Track each female's cycle independently; never synchronize all females to one shared timer.
- During heat, show a soft pink aura and floating red hearts. The female approaches and follows a nearby eligible male for a short, bounded interval, then can select another eligible male and pursue him. Repeat while heat remains active.
- Avoid stuck pursuits, rapid target switching, and pursuit of unavailable cats. Add cooldowns and clean up state when heat ends.
- Keep aura and hearts readable in the pixel-art style without obscuring gameplay.

### Pregnancy and kitten life stages

- Pregnancy lasts exactly one in-game day, using the simulation clock.
- Multiple females may become pregnant at the same time. Each pregnancy, birth timer, litter, and postpartum state must be independent. One female's pregnancy, birth, nursing, or cooldown must never pause, reset, or delay another female's cycle.
- At birth, create a litter. During the first day, newborn kittens stay together near their mother or birth location.
- During life days two and three, kittens follow their mother, with individual movement temperaments: clumsy/unsteady, fast, or slow. Prevent permanent separation or getting stuck.
- During life day four, kittens remain visibly kittens but can choose destinations and move independently.
- At the start of life day five, transition them into the normal adult cat stage.
- Define age boundaries consistently so kittens do not skip stages or transition twice after save/load. Persist birth time, age, and stage.

### Cat anatomy

- Add visible hind paws to every cat, matching the front paws in style, scale, animation, and perspective. Ensure correct rendering for kittens, all body types, idle, and walking animations.

### Breed genetics and appearance

- Create a data-driven breed catalogue. Each breed describes recognizable coat colors/patterns, relevant body traits, tail shape/length, and ear shape/size. Include breed variants in the reference/book UI.
- Generate incoming cats with randomized breed-associated and inherited body traits. Allow mixed combinations, partial breed traits, and occasional purebred arrivals.
- Give each arriving cat a configurable chance to be purebred. A purebred must have a coherent, complete set of defining traits for one catalogue breed; coat color alone is insufficient. Show purebred status in cat data/UI.
- Make traits heritable from both parents using the existing genetics system, with consistent inheritance and appropriate variation. Do not reroll appearance on each render.
- Unlock a breed only when offspring meet the full defining trait criteria. Mixed cats can carry partial traits without prematurely unlocking a breed.
- Add an in-game achievement book listing every breed, its reference appearance, coat/color variants, tail and ear shapes, and locked/unlocked status.
- On first qualifying offspring, permanently record the achievement, show a one-time notification, and update the book immediately.
- Preserve existing saves and achievement progress with safe defaults and migration/version handling.

### Quality and verification

- Keep mechanics integrated with existing cat state, simulation, rendering, UI, and save/load; avoid duplicate timers or competing sources of truth.
- Centralize configurable values including heat interval/duration, pursuit interval, pregnancy duration, life-stage boundaries, and purebred arrival probability.
- Test simultaneous pregnancies, independent heat cycles, heat target switching, birth across day boundaries, kitten behavior days one through four, adult transition on day five, hind-paw rendering, inheritance, purebred generation, breed completion, achievement persistence, and save/load.
- Verify existing gameplay still works in the OMGithub browser/preview workflow. Do not claim features are complete unless implemented and tested.
- Keep Android-readiness instructions intact while implementing gameplay. Do not generate APK/AAB unless explicitly requested.

## Cat World: zone 2 shelter, visitors, litter boxes, and cat conflicts

### Zone 2: shelter environment

- Add a second playable area called the Shelter (Refugio), represented as a house viewed from above and consistent with the existing top-down pixel-art style.
- Furnish it with interactive cat toys, beds, and litter boxes. Cats should be able to autonomously choose and use these objects according to their needs and the simulation's existing behavior system.
- Let the player place or interact with the shelter objects if the existing game supports object interaction; do not break navigation or cat movement around furniture.
- Cats arriving at the shelter appear inside a visible pet carrier/basket. Animate or otherwise clearly communicate their arrival, then let them enter the shelter space through the normal game flow.

### Litter-box use and cleaning

- Cats can choose a litter box to relieve themselves. Show a clear, brief, appropriate animation/state while they are using it.
- The player can click/tap the litter box or the waste left in it to clean it. Cleaning must visibly remove the waste and update the box's cleanliness state.
- Cats may occasionally relieve themselves outside a litter box, leaving a visible cleanup target. The player can click/tap the mess to clean it.
- If the player clicks/taps a cat while it is actively relieving itself outside the box, interrupt that behavior and apply a persistent, sensible training/avoidance response so that this cat is less likely to repeat the behavior. Do not make one click magically eliminate the behavior forever; use a clear behavior probability/cooldown or training progression.
- Do not let cleaning clicks accidentally select, move, or trigger unrelated actions on the cat or nearby objects.

### Visitors and adoption decisions

- Every five in-game days, schedule a visitor event at the shelter. A visit event may include multiple people arriving; do not restrict the event to exactly one visitor.
- Visitors come to view the available cats before choosing. Give each visitor a simple, visible browsing/inspection behavior and allow them to consider different cats.
- When a visitor indicates a choice, present the player with three explicit decisions for that visitor/cat: let the visitor continue looking, allow the visitor to take/adopt the chosen cat, or have the visitor leave without adopting.
- The player, not the visitor AI, makes the final decision. Never remove or adopt a cat without the player's explicit selection.
- If the player chooses to keep the visitor browsing, allow them to inspect other available cats. If the player chooses adoption, remove only the selected cat and record the adoption appropriately. If the player chooses that the visitor leaves, end that visitor's visit without changing cat ownership.
- Support multiple visitors in the same event without overlapping prompts or accidentally assigning the same cat to multiple visitors. Keep visitor and adoption state stable across save/load.

### Cat fights

- Cats may occasionally get into conflicts with one another based on configurable behavior/personality/compatibility rules.
- During a fight, show clear small fight symbols above the involved cats so the player can recognize the event. Add readable brief animations or state changes consistent with the pixel-art style.
- Prevent endless fights: include duration limits, cooldowns, disengagement, and recovery. Avoid fights involving kittens or cats that are otherwise unavailable, unless an existing game rule explicitly supports it.
- Make sure fight symbols do not obscure important UI or persist after the conflict ends.

### Verification

- Test entering and leaving the shelter, carrier arrivals, multiple visitors per five-day event, all three player visitor decisions, adoption of only the selected cat, litter-box use and cleaning, outside accidents and click-training, cat fights and cooldowns, and persistence after save/load.
- Preserve all existing Cat World features, Android compatibility preparation, and OMGithub workflow.

### Shelter interior: updated house design and enrichment

- Update the Zone 2 shelter's visual environment to look like a cozy house interior viewed from directly above: warm wooden floorboards and clean white walls. Keep the room readable as a top-down pixel-art space and preserve clear paths for cats and visitors.
- Include a comfortable sofa as a prominent piece of furniture. Cats may rest or nap on it when appropriate, with simple readable idle/rest animations.
- Add a cat climbing tree/scratching tower (a multi-level cat tree with scratching posts and platforms), not a human-scale skyscraper. Cats should be able to approach it, scratch it, climb or perch on it where the existing movement/rendering system allows.
- Add a dedicated cat bathroom area with litter trays/boxes. Cats can autonomously visit and use them, and the player can click/tap to clean them as described above.
- Add catnip as an interactive enrichment item, such as a small catnip plant or toy. Cats may approach it, sniff, rub against it, or play nearby for a short configurable period, with a playful but restrained animation/state.
- Keep furniture, cat tree, bathroom, litter trays, and catnip visually distinct and clickable. Ensure hitboxes match their visible positions and do not block cat navigation, visitor movement, or access to other objects.
- Use a coherent warm, domestic palette: natural wood tones, white walls, and comfortable furniture colors. Do not turn the shelter into an outdoor yard or retain a generic empty-room placeholder.
- Verify the new house layout at desktop and mobile sizes, including object interaction, cat pathfinding, visitor browsing, and unobstructed camera/UI.
