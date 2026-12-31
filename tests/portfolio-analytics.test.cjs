const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const exempt = {
  "gamehub/learning/index.html": "Ad-free learning activities for children and adults. No analytics or tracking.",
  "after-hours/index.html": "Unlisted couples app with separate authentication and no portfolio analytics.",
  "rambling/index.html": "Private journal and sketchbook. No advertising or analytics.",
  "daycurrent.html": "Local-first task workspace; intentionally no analytics or external scripts.",
  "arcade-app/offline.html": "Service worker offline fallback, deliberately free of analytics.",
  "apps/public/index.html": "Separate React application; not a root static-site runtime entry.",
  "gaming/client-sites/boomwave/index.html": "Client-site example; separate owner/consent decision.",
  "gaming/client-sites/wastelens/index.html": "Client-site example; separate owner/consent decision.",
  "minigame/Revive-nature/.trashed-1789507012-index.html": "Trashed legacy file.",
  "minigame/_template/index.html": "Developer template, not a published game; copy the analytics include when creating a public game.",
  "minigame/revive-nature/Index.html": "Empty legacy duplicate (case differs).",
  "privacy-policies-apps/rambling-privacy.html": "Privacy-policy page, deliberately untracked.",
  "projects/clearledger/app/index.html": "Local finance workspace; no analytics or external scripts permitted.",
  "projects/clearledger/app/import-guide.html": "Financial import documentation, deliberately untracked.",
  "projects/captains-book/index.html": "Private offline viewer with explicit no-analytics contract and restrictive CSP.",
  "sharktoothify/index.html": "Separate proprietary application; do not change without permission."
};
const source = fs.readFileSync(path.join(root,'portfolio-analytics.js'),'utf8');
test('all tracked public HTML entry points use the shared loader once except documented exemptions', () => {
  const paths = execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(p=>/\.html?$/i.test(p));
  for (const p of paths) {
    const html = fs.readFileSync(path.join(root,p),'utf8');
    const shared = (html.match(/src=["']\/portfolio-analytics\.js["']/g)||[]).length;
    assert.doesNotMatch(html, /googletagmanager\.com\/gtag\/js|\bgtag\(/, p);
    assert.equal(shared, Object.hasOwn(exempt,p) ? 0 : 1, p);
  }
});
function harness(href, referrer = '') {
  const window = {}, loaded = [];
  const document = {addEventListener:()=>{},title:'Test page',referrer,createElement:()=>({}),head:{appendChild:s=>loaded.push(s)}};
  const context = vm.createContext({window,document,location:new URL(href),URL,URLSearchParams,Date});
  const run = () => vm.runInContext(source,context);
  return {window,loaded,run};
}
test('production loader configures one GA4 instance and strips sensitive URL details', () => {
  const h = harness('https://michellew.io/minigame/retro-classics/index.html?game=cornhole&email=test%40example.org#private','https://example.org/ref?private=yes#secret');
  h.run(); h.run();
  assert.equal(h.loaded.length,1);
  assert.equal(h.loaded[0].src,'https://www.googletagmanager.com/gtag/js?id=G-9D74M6L9M7');
  const config = h.window.dataLayer.find(row => row[0] === 'config');
  assert.equal(config[0],'config');
  assert.equal(config[1],'G-9D74M6L9M7');
  assert.equal(config[2].send_page_view,false);
  assert.equal(h.window.dataLayer.filter(row => row[0] === 'config').length,1);
  const views = h.window.dataLayer.filter(row => row[0] === 'event' && row[1] === 'page_view');
  assert.equal(views.length,1);
  assert.equal(views[0][2].page_location,'https://michellew.io/minigame/retro-classics/index.html?game=cornhole');
  assert.equal(views[0][2].page_referrer,'https://example.org');
});
test('local previews, OAuth callbacks and unknown game parameters are safe', () => {
  for (const href of ['http://localhost:3000/','https://example.org/','https://michellew.io/retro-player-profile.html#access_token=private','https://michellew.io/retro-player-profile.html?Code=private']) {
    const h = harness(href); h.run(); assert.equal(h.loaded.length,0,href);
  }
  const h = harness('https://michellew.io/minigame/retro-classics/index.html?game=unknown'); h.run();
  assert.equal(h.window.dataLayer.find(row => row[1] === 'page_view')[2].page_location,'https://michellew.io/minigame/retro-classics/index.html?game=coin');
});

test('UTM attribution and allowlisted event fields', () => {
  const h=harness('https://michellew.io/retro-game-hub.html?utm_source=facebook&utm_medium=organic_social&utm_campaign=cornhole_promotion&utm_content=private-user-text&email=private');
  h.run();
  assert.equal(h.window.dataLayer.find(row => row[1] === 'page_view')[2].page_location,'https://michellew.io/retro-game-hub.html?utm_source=facebook&utm_medium=organic_social&utm_campaign=cornhole_promotion');
  h.window.portfolioAnalytics('game_select',{game_id:'backyard-cornhole',email:'private'});
  assert.equal(h.window.dataLayer.at(-1)[1],'game_select');
  assert.equal(h.window.dataLayer.at(-1)[2].game_id,'backyard-cornhole');
  assert.equal(h.window.dataLayer.at(-1)[2].email,undefined);
  const count = h.window.dataLayer.length;
  h.window.portfolioAnalytics('game_select',{game_id:'private'});
  h.window.portfolioAnalytics('arbitrary',{email:'private'});
  assert.equal(h.window.dataLayer.length,count);
});

test('catalog games can emit selection events', () => {
  const h = harness('https://michellew.io/retro-game-hub.html');
  h.run();
  for (const game_id of ['plinko', 'solitaire', 'focus-garden']) {
    h.window.portfolioAnalytics('game_select', { game_id });
    const event = h.window.dataLayer.at(-1);
    assert.equal(event[1], 'game_select');
    assert.equal(event[2].game_id, game_id);
  }
});

test('a tag failure cannot escape into the gameplay or account caller', () => {
  const h = harness('https://michellew.io/retro-game-hub.html');
  h.run();
  h.window.gtag = () => { throw new Error('Tag unavailable'); };
  assert.doesNotThrow(() => h.window.portfolioAnalytics('login', { method: 'email' }));
  assert.doesNotThrow(() => h.window.portfolioAnalytics('game_complete', { game_id: 'heads-or-tails' }));
});


test('ClearLedger tracks the public project only and rejects financial payloads', () => {
  const h = harness('https://michellew.io/projects/clearledger/'); h.run();
  assert.equal(h.loaded.length,1);
  h.window.portfolioAnalytics('project_open',{project_id:'clearledger',placement:'catalog',balance:12345,merchant:'example'});
  const event=h.window.dataLayer.at(-1);
  assert.equal(event[1],'project_open');
  assert.equal(event[2].project_id,'clearledger');
  assert.equal(event[2].balance,undefined);
  assert.equal(event[2].merchant,undefined);
  for (const page of ['app/','app/index.html','app/import-guide.html']) {
    const workspace=harness('https://michellew.io/projects/clearledger/'+page);workspace.run();assert.equal(workspace.loaded.length,0,page);
  }
  const html=fs.readFileSync(path.join(root,'projects/clearledger/app/index.html'),'utf8');
  assert.doesNotMatch(html,/portfolio-analytics|googletagmanager/);
  assert.match(html,/script-src 'self'/);
  assert.match(html,/connect-src 'self'/);
  const app=fs.readFileSync(path.join(root,'projects/clearledger/app/app.js'),'utf8');
  assert.doesNotMatch(app,/googletagmanager|portfolioAnalytics|clearledger\.private-test/);
  assert.match(app,/clearledger\.public\.v1/);
  new vm.Script(app);
  const sample=JSON.parse(fs.readFileSync(path.join(root,'projects/clearledger/app/sample.json'),'utf8'));
  assert.equal(sample.settings.demo,true);
  assert.ok(sample.accounts.every(a=>a.id.startsWith('demo-')));
  assert.ok(sample.transactions.every(t=>t.id.startsWith('fiction-')));
});

test('Daycurrent remains an untracked local-first workspace', () => {
  const html=fs.readFileSync(path.join(root,'daycurrent.html'),'utf8');
  assert.match(html, /<meta name="robots" content="noindex,nofollow,noarchive">/);
  assert.doesNotMatch(html, /portfolio-analytics|googletagmanager|<script\b[^>]*\bsrc\s*=/i);
  assert.doesNotMatch(html, /\bfetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\s*\(/);
});

test('productivity ads are confined to public listings and never run in app shells', () => {
  const loader=fs.readFileSync(path.join(root,'productivity-sponsor.js'),'utf8');
  const publicPages=['projects.html','projects/rambling/index.html','projects/clearledger/index.html'];
  for(const file of [...publicPages,'rambling/index.html','daycurrent.html','projects/clearledger/app/index.html','projects/captains-book/index.html']){
    const eligible=publicPages.includes(file);
    const html=fs.readFileSync(path.join(root,file),'utf8');
    assert.equal(html.includes('/productivity-sponsor.js'),eligible,file);
    assert.equal(html.includes('adsbygoogle'),eligible,file);
    const window={};window.top=window.self=window;
    const scripts=[];
    const document={querySelector:()=>({dataset:{adClient:'test'}}),createElement:()=>({}),head:{append:script=>scripts.push(script)}};
    vm.runInNewContext(loader,{window,document,location:new URL('https://michellew.io/'+file)});
    assert.equal(scripts.length,Number(eligible),file);
  }
});
test('After Hours stays isolated and unlisted during playtesting', () => {
  const entry = fs.readFileSync(path.join(root,'after-hours/index.html'),'utf8');
  assert.match(entry, /name="robots" content="noindex,nofollow/);
  assert.match(entry, /<iframe title="After Hours"/);
  assert.doesNotMatch(entry, /<script\s|adsbygoogle|portfolio-analytics/i);
  const scripts=[...entry.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length,1);
  const script=scripts[0][1];
  const digest=require('node:crypto').createHash('sha256').update(script).digest('base64');
  assert.ok(entry.includes("script-src 'sha256-"+digest+"'"));
  assert.ok(script.includes("const origin='https://afterhours.michellew.io/'"));
  assert.doesNotMatch(script,/fetch\(|XMLHttpRequest|sendBeacon|document.cookie/);
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'after-hours/after-hours.webmanifest'),'utf8'));
  assert.equal(manifest.scope,'/after-hours/');
  assert.equal(manifest.start_url,manifest.scope);
  for(const file of ['index.html','sitemap.xml']){
    assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'), /after-hours\/|afterhours\.michellew\.io/i);
  }
});
