# Codex implementation handoff — artwork sprint 2026-12-10

**Scope:** art-only candidate branch `art/asset-sprint-20261210-v9` from `fcb3cdde6785182481947c51b3705126d4b5dd26`. Do not merge, deploy production, change SQL, or overwrite other Codex sessions. The source and exact image bytes are staged as four JSON payloads under `docs/retro-game-hub/art-sprint-2026-12-10/` (static candidates, not live assets). The full source packs, PNG/WebP/SVGs, visual previews and QA results are in the ChatGPT Library under `/Retro Game Hub/`.

## Packages and acceptance status

| Pack | Contents | Library |
|---|---|---|
| Survive 2026 V9 | 39 item WebPs, 4 HUD PNGs, 640×360 candidate thumb; V8 cleaned review poses, new 7-pose layered rig, manifests and visual QA | `/Retro Game Hub/Survive 2026/survive_2026_art_package_v9.zip` |
| Community Garden V1 | 12 stage WebPs, PNGs and SVGs; preserve existing saved emoji state | `/Retro Game Hub/Community Garden/community_garden_art_package_v1.zip` |
| Inbox Hero V1 | 9 UI WebPs, PNGs and SVGs; no correct-answer visual leaks | `/Retro Game Hub/Inbox Hero/inbox_hero_art_package_v1.zip` |
| GH-118 catalog V1 | 33 title icons, 128×128 transparent, 86,220 bytes total WebP, existing motifs reused for Inbox/Garden | `/Retro Game Hub/retro_game_hub_catalog_icons_v1.zip` |

All static assets are candidates for controlled integration: raster and isolated responsive preview QA passed; physical-device, gameplay, performance and owner visual acceptance pending. The illustrated V8 character is still provisional; cleanup does not fix missing anatomy. Alternative rig geometry passed 504 pose/tier combinations, not aesthetic approval. No new paid/OpenArt work (4 credits remain).

Survive preview: https://survive-2026-art-preview-gqlon9736-pharmermichelle17-5199.vercel.app and `/rig.html`. Vercel READY deployment `dpl_29a8TRKBMukuFQ7tum7SdKGinW5h`; both authenticated HTTP 200, no production alias or services. Login may be required.

## Materialize exact static candidate bytes in a separate integration branch

Each JSON has `assets` entries with `destination`, `bytes`, `sha256`, `base64`, along with editable SVG source, manifest, individual game handoff and isolated QA. Read the handoff before copying. Run this Python from repository root for one chosen payload, never automatically in deployment. This intentionally refuses overwrite and validates all paths/checksums first.

```python
import base64, hashlib, json
from pathlib import Path
root = Path.cwd().resolve()
payload = json.loads(Path('docs/retro-game-hub/art-sprint-2026-12-10/survive-2026.json').read_text())
allowed = ('minigame/survive-2026/assets/art-v9/', 'minigame/assets/community-garden/art-v1/', 'minigame/assets/inbox-hero/art-v1/', 'images/retro-hub-icons/v1/')
outputs = []
for a in payload['assets']:
    dest = a['destination']
    assert dest == 'images/survive-thumb.png' or dest.startswith(allowed), dest
    path = (root / dest).resolve()
    assert path.is_relative_to(root) and not path.exists(), path
    data = base64.b64decode(a['base64'], validate=True)
    assert len(data) == a['bytes'] and hashlib.sha256(data).hexdigest() == a['sha256'], dest
    outputs.append((path, data))
assert len({p for p, _ in outputs}) == len(outputs)
for path, data in outputs:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('xb') as f:
        f.write(data)
```

If a destination already exists, review and resolve it explicitly; do not overwrite another session's work. Do not load the JSON in the live app; decode the files once and use normal asset URLs. Stage only the selected pack and manifest. For Survive, use item-only subset first; HUD and thumbnail independently after review. Rig bytes remain in the full Library ZIP and should not be added until approval.

## Integration order

1. Survive: coordinate #150 (head `19fb52fa1125d816edf5ffcd6c4dd71622e22e3b` observed) and #146. `drawEntity`: lookup `entity.data.type`, draw decoded cached image at `entity.size*1.42`, preserve shape/color, opacity, fallback and collision. `drawPlayer` visual-only if rig approved, read `p.wardrobe`, use nominal feet (160,356), origin (160,184), 320×384 source at 64px height, mirror actual displacement. Idle 500ms, run 110ms 1/2/3/2, collect/hurt 180ms only on actual event. See payload `handoff` and rig manifest for precise layering. Existing p95 low 66.7ms/mid 50ms remains over budget; compare before/after, heap, cold transfer, regression start/help/three-hit loss/replay and actual phone.
2. Catalog: `retro-game-hub.html`, `.game-tile-icon` currently aria-hidden. Coordinate #126. Map by ID, fixed dimensions (32–36 CSS px), fallback to existing emoji and preserve title, spotlight, filter, keyboard focus, routes. Wide cover images and existing game art untouched.
3. Garden: `createGrid`, map exact saved emoji tokens to artwork; keep `plantStages`, `tiles`, checkpoint version 1, costs, KPI and ARIA/focus. Empty soil CSS-only. Test saved checkpoint reload, merge, spent plot, expansion, mobile and large-grid scroll.
4. Inbox: coordinate #119/#147. Add decorative icons beside existing action text. Never classify or style unseen correct answer based on message type. Preserve button handlers, lives, scores, checkpoints, proof, XP. Test all actions, wrong/correct feedback, terminal loss/replay and reload.
5. Audit next titles before replacing game artwork; see full tracker. Keep real-game acceptance separate from isolated asset QA.

Jira: GH-102 Survive regression, GH-118 catalog art, GH-156 tracker; GH-119 Cornhole wearables and GH-103 Acorn remain future review. No issue should be marked Done solely because artwork is prepared.

## December 10 owner acceptance and current QA

Michelle tested both isolated Survive V9 phone previews and approved overall art and wardrobe visuals; she requested publication and agreed to wait for integrated validation. GH-102 comment 10481 and #150 review 6285574083. The alternate layered rig is approved for integration, not proof of per-layer performance, gameplay or XP. No further isolated visual signoff needed. #150 head 19fb52fa1125d816edf5ffcd6c4dd71622e22e3b passed 3/3 hosted workflows; newer local render optimization achieved low p95 33.3/33.3 ms (50 ms budget), mid 16.8/16.7 ms (34 ms budget), before art integration. Prior over-budget samples above are historical. Re-run after assets are installed. No art integration, production deploy or unrelated release authorization. Full rig assets remain in Library ZIP, not the static JSON. See [current evening reconciliation](https://github.com/pharmermichelle/Personal-Portfolio/blob/docs/codex-handoff-20261209/docs/retro-game-hub/codex-evening-reconciliation-2026-12-10.md). Other art packs remain candidates awaiting review.
