// Update an extracted December 27 kit in place. No network or database access.
// Each original file is retained next to the update for rollback.
const fs=require('node:fs');
const path=require('node:path');
if(!process.argv[2])throw Error('Pass the extracted kit directory');
const dir=path.resolve(process.argv[2]);
const read=file=>fs.readFileSync(path.join(dir,file),'utf8').replaceAll('\r\n','\n');
for(const file of ['auth.mjs','Retro.ps1','SCHEMA.md','parity.mjs','main.versions'])read(file);
const changes=updateKit(read,'8cc4bd82d93f3ac8b130a0fff849998fc49612a4');
for(const file of Object.keys(changes)){
  if(fs.existsSync(path.join(dir,file+'.before-routing')))throw Error('Already backed up. Inspect '+file);
}
for(const file of Object.keys(changes)){
  const original=path.join(dir,file);
  fs.copyFileSync(original,original+'.before-routing',fs.constants.COPYFILE_EXCL);
}
for(const [file,content] of Object.entries(changes))fs.writeFileSync(path.join(dir,file),content);
console.log('Updated owner instructions and optional routing frontend. Backend stays on #220.');

function updateKit(read,routeSHA){
  const hub='2d5c5099f3c9b8433de716922ffb9ff4dbaa7f88';
  const garden='52e8ec822cb332c5021be54aeacc91f54cf2294a';
  if(!/^[0-9a-f]{40}$/.test(routeSHA))throw Error('Expected reviewed routing commit');
  const changes={};
  function swap(text,before,after){
    if(!text.includes(before))throw Error('Unexpected kit version near '+before);
    return text.replaceAll(before,after);
  }
  const old=read('prepare.mjs');
  if(!old.includes(hub)||!old.includes('!== 43')||!old.includes("resolve(import.meta.dirname, '../repo')"))throw Error('Use the existing 43-migration owner kit');
  let script=swap(old,'const files = git(',`// Optional, separate routing frontend. Never change the pinned backend.
const routing = process.env.RETRO_ROUTES === '1';
const frontend = routing ? '${routeSHA}' : base;
const files = git(`);
  script=swap(script,"'-z', base)","'-z', frontend)");
  script=swap(script,'arcade-app|assets|images|minigame','arcade-app|assets|images|minigame|gamehub');
  script=swap(script,"tar,base,'retro-*'","tar,frontend,...(routing?['gamehub']:[]),'retro-*'");
  script=swap(script,'if (keys !== 4)',`if (routing && files.filter(file=>/^gamehub\\/(?:[a-z0-9-]+\\/)?index\\.html$/.test(file)).length!==39)
  throw Error('Expected Hub and 38 games');
if (keys !== (routing ? 5 : 4))`);
  script=swap(script,"base-uri 'none'",`base-uri '\${routing?'self':'none'}'`);
  changes['prepare.mjs']=script;
  const prev='bc8230b2b5ec49aa04b8ff4a2089499b61549df0';
  const start=swap(read('START-HERE.md'),prev,garden);
  changes['START-HERE.md']=swap(start,'http://127.0.0.1:4177/','http://127.0.0.1:4177/gamehub/focus-garden/')
    .replace('17, 18, 25, 31','17, 18, 25, 29, 31')
    .replace('## Cleanup',`## Clean addresses in this session

Keep the same temporary firewall rules and test CA until both builds have been checked. The normal Start command above still uses #220. Use these steps after stopping that server and before cleanup. In PowerShell 7 from C:\\RetroReview, with the phone connected, run

~~~powershell
git -C repo fetch origin feature/gamehub-routes feature/focus-garden
git -C repo cat-file -t ${routeSHA}
git -C garden rev-parse HEAD
~~~

Require commit and ${garden}. If you already had a detached garden checkout at the previous version, check git -C garden status --short first. Only when clean, run git -C garden switch --detach ${garden} and restart the USB server. Never overwrite local edits.

~~~powershell
$env:RETRO_ROUTES='1'
try { .\\kit\\Retro.ps1 Start } finally { Remove-Item Env:RETRO_ROUTES -ErrorAction SilentlyContinue }
~~~

The printed old Hub still works. Open https://PC-IP:8443/gamehub/ using your test PC address. This second run uses the reviewed routing frontend with the same local 43-migration service. Do not infer #220 reward behavior from the older frontend. Never use real credentials. Stop on a failed key count or external connection. Check local traffic with USB inspection again.

1. Open /gamehub/survive-2026/?utm_source=facebook&probe=1#test and refresh. Keep the query and fragment. Share must offer the clean game path without either. Do not send it.
2. Compare /minigame/retro-classics/index.html?game=2048 with /gamehub/2048/. Verify the same game and best. Open a different Classic and check the title, then return to the clean library.
3. Sign in using test A from a clean game. Verify return to that specific game, existing XP totals, records, Trophy Room and equipped gear. Sign out, switch to B, confirm isolation. Repeat with TalkBack and enlarged text. No real OAuth.
4. On the separate USB garden origin, open /minigame/focus-garden/index.html and /gamehub/focus-garden/ on the same port. Move on one and reload the other. Check daily resume, backup recovery on disposable data, glade changes and beds 17, 29, 31, 38 and 40. The USB server intentionally substitutes Reload garden for Hub navigation.
5. Stop Caddy with Ctrl+C. The kit excludes the production service worker and ads. Test the installed app only after an approved publication, including normal launch, Home Screen shortcut, network loss, offline fallback and reconnect. No offline gameplay promise.

## Cleanup`);
  changes['OWNER.md']=read('OWNER.md').replace('17, 18, 25, 31','17, 18, 25, 29, 31').replace('| Finish |','| Clean URLs | Follow “Clean addresses in this session” in START-HERE before removing the CA. | Legacy and clean paths share progress. Query and fragment survive refresh. |\n| Finish |');
  changes['RELEASE.md']=`# Release decision sheet • Separate approvals

## Preferred sequence

1. **Routing #224 alone** on current main. Confirm the main SHA, independent diff, refreshed Pages version and CI. Check all 38 game aliases and both Hub entries, auth return allowlist, PWA identity and QR/share targets on private staging. Require owner approval for merge and Pages publication. No database, gateway or billing action. Focus Garden is absent. If #220 is going first instead, regenerate all entries against that approved main and repeat acceptance before routing publication.
2. **Public smoke gate** after authorized routing publication. Require HTTPS 200 on /gamehub/ and /gamehub/survive-2026/ on direct GET and refresh. Inspect raw canonical, og:url, og:image and X tags, image dimensions and Facebook preview. Check query and hash retention, home screen launch and offline fallback, login return, records and disabled multiplayer. Compare original game URLs. Keep Buffer untouched until a separate edit approval. Recheck scheduled status first and never edit sent items.
3. **Hub #220** remains frozen at ${hub}. Reconcile the released routes in a new integration revision with explicit approval. Resolve both version labels, catalog links, auth guards, artwork and any new game entry markup. Rerun node tools/gamehub/build.cjs and its --check, then full CI, parity and device acceptance. Do not serve the generated pages from the preceding game versions.
4. **Focus Garden #223** after #220. Reconcile main and ${garden}, register the approved slug once and regenerate. Require 39 games, restored original saves and independent publication approval. Check the clean and original garden entries, daily puzzle, shared progress and card artwork. Hold Week 2 until the approved link works publicly.
5. **Live account rewards** need their own approved verifier, staged integration and activation decision. Keep the crown and Garden XP isolated.

## Routing rollback

Before publication record the previous Pages artifact, SHA and PWA manifest. If links break, stop promotion, revert navigation and share generation first and preserve any advertised paths as same-origin legacy redirects with search and hash intact. For Classics retain the route's game selector. Restore the earlier compatible worker without clearing site data. If emergency full rollback removes an alias, keep promotion paused and restore compatibility before resuming. No changes to identity, game saves or reward data.

## Routing release notes draft

Shorter links now open the Arcade Hub and individual games directly. Existing bookmarks still work and your progress stays on the same site.

`+read('RELEASE.md').split('## Before #220').slice(1).map(x=>'## Before #220'+x).join('').replace('bc8230b2b5ec49aa04b8ff4a2089499b61549df0',garden);
  return changes;
}
