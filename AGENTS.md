# MichelleW.io repository

Start with the task's application and the [repository map](docs/repository-maintenance.md).
Scope file discovery to that application and its documented dependencies.
Confirm a runtime reference or deployment requirement before classifying committed
media or generated output as disposable.

## Retro Game Hub

Start with [the project index](docs/retro-game-hub/README.md) and [the prioritized backlog](docs/retro-game-hub/backlog.md). This repository also hosts a personal portfolio and other apps. Scope edits to the arcade feature being worked on.

- Start from current `main` on a development branch. Open a pull request and obtain approval before merging or deploying.
- Preserve existing accounts, saves, gameplay, artwork, deployment settings and AdSense integrations. Keep game-specific progression rules.
- Use synthetic accounts and isolated services for testing. Never apply migrations or change production data without explicit approval. Never commit privileged keys, tokens or personal player data.
- Use local mock advertisements for browser automation. Do not load or interact with live advertisements in automated tests.
- Run relevant checks and document the commit, scope and result. Live service availability, ad delivery and production data policies need independent verification.
- For every public Arcade frontend release, increment the visible `#arcade-release-version` in `retro-game-hub.html` and its accessible label together. The first numbered release is `v1.0.0`; increment patch for fixes and polish, minor for features, major for breaking changes. Set the next unused version against current main before final CI and exact-head publication approval; never change a frozen approved head silently. Record version, commit and Pages run in the release handoff. The number identifies the served hub release, not every independently loaded game asset or backend version. Do not add it to professional portfolio pages.
- Jira project `GH` uses To Do for pending work, In Progress during implementation, In Review while awaiting owner testing, and Done only after the owner approves. Never transition an issue to Done on the owner's behalf.
- Update arcade documentation alongside changes to shared contracts, player-facing rules or test procedures.
- Start new games from [the game template and acceptance checklist](docs/retro-game-hub/new-game.md).
- Register a per-route budget and exercise the first gameplay action on both mobile profiles. Use the [performance procedures](docs/retro-game-hub/mobile-performance.md) and keep raw results with PR and Jira acceptance evidence.
