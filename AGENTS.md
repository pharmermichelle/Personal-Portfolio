# MichelleW.io repository

## Mandatory Codex usage-conservation rules

The owner has a fixed included usage allowance. Spend it on implementation, debugging and essential verification, not project administration. These are default requirements for every application in this repository. Only an explicit owner instruction may expand the assigned scope; existing safety and approval gates still apply.

- **Scope:** Work only on the named task, issue, PR or explicitly bounded batch. Use the requested branch/PR when supplied; otherwise follow the branch rules below. Do not pick up another task, clear the backlog, invent features, refactor unrelated code, restyle unrelated pages, or fix incidental findings. Report relevant out-of-scope findings in one line. "Continue" means finish the current assigned scope, not start an open-ended sprint.
- **Discovery:** Read the relevant instructions, supplied file paths, affected source and direct dependencies. Use narrow searches and bounded excerpts. Do not inventory the repository, all games, all PRs, all Jira issues, or read entire handoffs/backlogs unless explicitly assigned. Reuse verified context and evidence; do not repeatedly reread unchanged files or logs.
- **Administration:** Do not call Jira or other project-management tools, create/transition/comment on tickets, update administrative trackers, handoff documents, status dashboards, roadmaps or release summaries, or audit unrelated PRs. ChatGPT handles these separately. Do maintain essential technical documentation, contracts, tests and release metadata required by the actual change. If an existing instruction calls for administrative evidence, return that evidence in the final report instead of writing it to Jira or a handoff.
- **Implementation:** Make the smallest correct, maintainable change; reuse existing patterns, tools and dependencies. Avoid speculative work, unnecessary dependency installs, generated assets, screenshots, verbose logs, or tool calls. Do not launch parallel agents, extra environments, broad investigations or autonomous follow-on tasks without explicit approval.
- **Verification:** Run the smallest relevant tests plus required security, regression, performance and release checks for the affected scope. Reuse passing evidence only when it is still valid for the applicable code and commit. Do not repeat identical successful tests or poll unchanged CI continuously. Never skip required checks, weaken assertions, fabricate results or bypass release gates to save usage.
- **Costs:** Do not buy credits, enable paid plans or add paid services. Use existing free/local or isolated test resources. If paid resources, production access or wider scope are necessary, stop and report the blocker.
- **Stop:** Finish when the assigned acceptance criteria are met, or stop at a genuine blocker. After two unsuccessful repetitions of the same approach, do not loop; try a materially different targeted approach only if justified, otherwise report the blocker. Do not keep working to fill a time window. If CI is pending, report its exact head and link rather than repeatedly polling, unless the task explicitly requires final verification.
- **Handoff:** Give one concise final report (target 150 words, excluding necessary safety details): completed changes; tests and pass/fail/pending results; branch/PR, exact commit SHA and release version if relevant; blockers, owner acceptance or suggested Jira status; and material out-of-scope findings if any. Do not produce duplicate reports. Never claim unverified work is complete.

Start with the task's application; consult the [repository map](docs/repository-maintenance.md) only as needed to locate relevant files.
Scope file discovery to that application and its documented dependencies.
Confirm a runtime reference or deployment requirement before classifying committed
media or generated output as disposable.

## Retro Game Hub

Use [the project index](docs/retro-game-hub/README.md) as needed for relevant technical context; consult [the prioritized backlog](docs/retro-game-hub/backlog.md) only when task selection is explicitly requested. This repository also hosts a personal portfolio and other apps. Scope edits to the arcade feature being worked on.

- For new work, start from current `main` on a development branch; for an assigned existing PR, use its designated branch. Open or update the task's pull request and obtain approval before merging or deploying.
- Preserve existing accounts, saves, gameplay, artwork, deployment settings and AdSense integrations. Keep game-specific progression rules.
- Use synthetic accounts and isolated services for testing. Never apply migrations or change production data without explicit approval. Never commit privileged keys, tokens or personal player data.
- Use local mock advertisements for browser automation. Do not load or interact with live advertisements in automated tests.
- Run relevant checks and document the commit, scope and result. Live service availability, ad delivery and production data policies need independent verification.
- For every public Arcade frontend release, increment the visible `#arcade-release-version` in `retro-game-hub.html` and its accessible label together. The first numbered release is `v1.0.0`; increment patch for fixes and polish, minor for features, major for breaking changes. Set the next unused version against current main before final CI and exact-head publication approval; never change a frozen approved head silently. Return version, commit and Pages run in the final report for ChatGPT to record in the release handoff. The number identifies the served hub release, not every independently loaded game asset or backend version. Do not add it to professional portfolio pages.
- Report recommended Jira status only: To Do for pending work, In Progress during implementation, In Review while awaiting owner testing, and Done only after owner approval. Do not write to Jira.
- Update arcade documentation alongside changes to shared contracts, player-facing rules or test procedures.
- Start new games from [the game template and acceptance checklist](docs/retro-game-hub/new-game.md).
- Register a per-route budget and exercise the first gameplay action on both mobile profiles. Use the [performance procedures](docs/retro-game-hub/mobile-performance.md) and keep raw results with PR acceptance evidence and return references for ChatGPT to record in Jira.
