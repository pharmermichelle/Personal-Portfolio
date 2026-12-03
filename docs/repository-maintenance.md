# Repository maintenance

| Work area | Start here |
| --- | --- |
| Professional portfolio | Root HTML and `portfolio*.css`, then `projects/` or `live-ops/` for the relevant page |
| Events and Feedback React app | `apps/AGENTS.md`, `apps/package.json`, `apps/src/` |
| Retro Game Hub | `docs/retro-game-hub/README.md` and the target game in `minigame/` |
| Offline applications | The target application's local worker, manifest and assets |
| Shared browser regressions | `playwright.config.js`, `tests/browser/`, and the arcade workflow |

Use path-scoped searches. Exclude dependency trees, archives, and generated
bundles during initial source discovery. Include them when tracing published
URLs, fallback assets, service-worker precaches or recovery procedures.

- Use lockfiles and clean installs to verify dependencies before replacing
  tracked generated trees. Compare dependency use within each application
  before attempting deduplication across independently deployed apps.
- Keep OS metadata, editor backups and local environment files untracked.
  Review staged paths and enable repository secret scanning and push protection
  where available. Use placeholders in committed environment templates.
- Keep deployed build output until a replacement publication path is verified.
  Check new large assets for actual runtime need and record their size impact.
- Test changed internal links on the static site, including links from nested
  paths. Permit legacy link and asset exceptions only after reviewing their
  deployment or archival purpose.
- Prefer targeted diagnostic logs. Check browser errors in relevant tests
  and review console changes without recording player data or credentials.
