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

## Cat World: gameplay, breeding, growth, breeds, and achievements

- Work on the existing Cat World project in this branch. Preserve its current game, architecture, art direction, systems, saves, and OMGithub workflow. Do not replace it with a new game or unrelated prototype.
- Before editing, inspect the current implementation and data flow, especially `js/config.js`, `js/state.js`, `js/genetics.js`, `js/systems.js`, `js/cat-actions.js`, `js/cat-core.js`, `js/render.js`, `js/sprites-cat.js`, and `js/ui.js`. Adapt names and file placement to the actual code rather than assuming these files are unchanged.
- Implement the following as integrated gameplay systems, not as disconnected visual effects. Keep timing configurable in one central place and use the game's existing day/time simulation.

### Female heat behavior

- Female cats can enter a heat state. While in heat, show a clearly visible soft pink aura around the female and floating red hearts.
- If a female has not had kittens, her heat cycle repeats every two in-game days. Track the last heat/cycle timing in persistent cat state and calculate the next eligible heat from the simulation clock; do not restart the two-day interval on every render or reload. A female that is pregnant or has already given birth to kittens must not be treated as a female that has never had kittens: pause the recurring pre-first-litter cycle while pregnant and define post-birth heat eligibility separately rather than incorrectly applying this rule. Do not trigger overlapping heat states.
- During heat, the female actively approaches and follows a nearby male cat for a short, bounded pursuit interval. After that interval, she may select another eligible nearby male and pursue him for a short interval. Repeat while the heat state remains active.
- Make target selection robust: do not let a female become stuck pursuing one unreachable cat, oscillate rapidly between targets, or pursue dead, unavailable, or otherwise ineligible cats. Add sensible cooldowns and state cleanup when heat ends.
- Make the aura and hearts readable in the existing pixel-art style and avoid obstructing the play area.

### Pregnancy and kitten life stages

- Pregnancy lasts exactly one in-game day. Use the game's simulation clock, not real-world elapsed time.
- At birth, create a litter of kittens. During their first day of life, keep the newborn kittens together as a group near their mother or birth location; they should not scatter independently.
- During life days two and three, kittens follow their mother. Give each kitten an individual movement temperament selected from at least three variants: clumsy/unsteady little steps, fast steps, and slow steps. Keep the behavior visibly kitten-like and prevent them from getting permanently stuck or separated.
- During life day four, kittens remain visually and behaviorally kittens, but can choose destinations and move around independently instead of automatically following their mother.
- At the start of life day five, transition them into the normal adult cat stage, using the game's existing adult appearance, movement, and behavior systems.
- Define age boundaries consistently so a kitten does not skip a stage or change twice after save/load. Persist birth time/age and stage state correctly.

### Cat anatomy

- Add visible hind paws to every cat. They must match the existing front paws in style, scale, animation, and perspective, while being positioned correctly for the top-down view.
- Ensure all cats, including kittens and cats with different body shapes or coat patterns, render the hind paws correctly. Check walking and idle animations so paws do not disappear, detach, or overlap unnaturally.

### Breed genetics and appearance

- Create a data-driven breed catalogue. Each breed definition must describe its recognizable combination of coat colors/patterns, body traits where applicable, tail shape/length, and ear shape/size. Include the breed catalogue and its variants in the game's reference/book UI so players can discover what distinguishes each breed.
- Generate incoming cats with randomized inherited/selected body traits and breed-associated appearance components. Do not make every cat a complete example of one breed: allow mixed combinations, partial breed traits, and occasional cats that arrive as purebreds.
- Give each arriving cat a configurable chance to be a purebred. A purebred must have a coherent, complete set of the defining traits for one catalogue breed; do not label a cat purebred based on coat color alone. Keep the probability configurable and make the result visible in its data/UI.
- Make breeding genetics heritable. Offspring should receive traits from both parents according to a consistent genetic model, with variation where appropriate. Use the existing genetics system as the foundation; do not replace it with unrelated random appearance rolls on every render.
- A breed is considered completed only when an offspring satisfies the full defining trait criteria for that breed. When the player first produces a qualifying cat, unlock that breed achievement. Mixed cats may carry useful traits toward a breed without unlocking it prematurely.
- Prevent duplicate unlock notifications while keeping the achievement permanently recorded in the save. Existing cats and saves must remain compatible; add safe defaults and migration/version handling for newly introduced fields.

### Breed achievement book

- Add an in-game achievement book/catalogue accessible to the player.
- Show every breed, its name, reference appearance, defining coat/color variants, tail shape, and ear shape. Clearly distinguish locked breeds from unlocked breeds.
- On the first successful breed unlock, record the achievement, show a clear one-time unlock notification, and update the book immediately.
- Preserve achievement progress across reloads and save/load. Do not reset existing player progress.

### Quality and verification

- Keep all new mechanics integrated with existing cat state, simulation, rendering, UI, and save/load code. Avoid duplicate timers or competing sources of truth.
- Make relevant values configurable (heat duration, pursuit interval, pregnancy duration, life-stage boundaries, purebred arrival probability) rather than scattering magic numbers through the code.
- Test heat target switching, pregnancy and birth across day boundaries, litter behavior on days one through four, adult transition on day five, hind-paw rendering, inheritance, purebred generation, breed completion, one-time achievement unlocks, and save/load persistence.
- Verify that existing gameplay still works and that the project runs in the current OMGithub browser/preview workflow. Do not claim a feature is complete unless it has been implemented and tested.
- Keep the existing Android-readiness instructions and any platform compatibility work intact while implementing these gameplay changes. Do not generate an APK/AAB unless the user explicitly requests it.
