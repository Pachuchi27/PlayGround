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

- Treat Cat World as an actual game project that currently runs in a web runtime, not as a generic website.
- Preserve the existing Cat World game, its visual identity, pixel-art top-down world, gameplay, simulation, genetics, cat behavior, and all existing features. Do not replace, redesign, simplify, or regenerate the game as a different prototype.
- Keep the browser/OMGithub build working as the current development and preview target.
- Architect new and changed gameplay code so that game rules, simulation, state, rendering, and UI are not unnecessarily coupled to browser-only APIs. Keep platform-specific capabilities behind small replaceable adapters where practical.
- Make the game usable on Android phones and tablets: responsive viewport, touch-first interaction, safe-area insets, readable controls, no hover-only actions, and no accidental browser gesture conflicts. Preserve desktop usability too.
- Persist player progress reliably. Centralize save/load behind a storage interface so the web implementation can continue using browser storage while a future Android wrapper can provide native/local storage if needed. Do not silently reset or invalidate existing Cat World saves; provide migration/version handling when save formats change.
- Keep assets, data, and imports compatible with a packaged local application: use valid relative paths, avoid dependencies on development-server-only URLs, and identify any remote services or resources that would prevent offline startup.
- Do not assume Capacitor, Cordova, a Progressive Web App, Trusted Web Activity, or a native Android rewrite is automatically the right solution. First inspect the current project and its APIs, then recommend the least disruptive packaging route with concrete reasons. Prefer reuse of the existing game code over a rewrite.
- Do not add Android build files, change frameworks, install packaging dependencies, or attempt to produce an APK/AAB unless the user explicitly requests that implementation step.
- When asked to prepare or package Android, first report the required changes, tooling, Android SDK/JDK/Gradle requirements, app identifier, permissions, offline behavior, signing requirements, and whether the target output is APK (direct installation/testing) or AAB (Google Play). Never claim an APK was built unless an actual artifact was produced and verified.
- Any future Android packaging must coexist with the OMGithub workflow. Do not replace OMGithub preview/deployment with GitHub Pages or another hosting workflow.
- Before changing files, inspect the current project and its existing instructions. Make the smallest necessary changes, explain affected files, and verify that the web game still launches and plays.
