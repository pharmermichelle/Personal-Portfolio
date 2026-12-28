// Local rehearsal only. Materialize the reviewed tree outside both Git and the web root.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, mkdtempSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
const dir = process.argv[2];
const root = resolve(import.meta.dirname, '../../..');
const pc = '127.0.0.1';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
const head = git('rev-parse','HEAD').trim();
let base = head;
if (!relative(root,resolve(dir)).startsWith('..')) throw Error('Use an external work directory');
const site = 'http://127.0.0.1:8443', api = 'http://127.0.0.1:8444';
const ref = 'dxemotgroklcjsbunspg';
const local = name => join(dir, name);
const read = name => readFileSync(local(name), 'utf8');
const sdk = readFileSync(local('sdk.js'));
if (createHash('sha256').update(sdk).digest('hex') !== '9f73dc4c7325b9eca904f9f2798eb7fe96b3caaabcddcf5f4563e90cf52bd835')
  throw Error('Wrong SDK');
const config = 'supabase/config.toml';
const edge = 'supabase/functions/retro-rewards/index.ts';
const prepared = existsSync(local('prepared'));
const recoverable = [
  'cbdfccad0fc2a1ba0aaab5bbb3d5b16e39c04fdc',
  '873e0cc7e50bc4bad1f690b77ebcf6084ccee9d7'
];
if (prepared && recoverable.some(sha => read('prepared') === sha + ' ' + site)) {
  // Recover the original reviewed candidate without switching its app or database code.
  base = read('prepared').split(' ')[0];
  if (git('diff','--name-only',base,head,'--','supabase','minigame','retro-*.js').trim())
    throw Error('Candidate code differs from the reviewed PC workspace');
}
if (!prepared) {
  const toml = read(config).replace(/^project_id = .*$/m, 'project_id = "retro111pc"')
    .replace(/^site_url = .*$/m, 'site_url = "' + site + '"')
    .replace(/^additional_redirect_urls = .*$/m, 'additional_redirect_urls = []');
  writeFileSync(local(config), toml);
  const archive = local('candidate.tar');
  git('archive', '--format=tar', '--output=' + archive, base, 'supabase/migrations', 'supabase/functions/retro-rewards');
  execFileSync('tar', ['-xf', archive, '-C', dir]);
  const source = read(edge).replace('"https://michellew.io","https://www.michellew.io"', JSON.stringify(site))
    .replace('"https://michellew.io"', JSON.stringify(site));
  writeFileSync(local(edge), source);
  writeFileSync(local('prepared'), base + ' ' + site);
}
if (read('prepared') !== base + ' ' + site || /michellew\.io|supabase\.co/.test(read(edge)) ||
    !read(edge).includes(site) || !read(config).includes('project_id = "retro111pc"') ||
    !read(config).includes('site_url = "' + site + '"') || readdirSync(local('supabase/migrations')).filter(x=>x.endsWith('.sql')).length !== 43)
  throw Error('Review local configuration and candidate version');
// Supabase CLI v2 uses auth.email.enable_signup to switch on the email
// provider. Only auth.enable_signup controls registration across providers.
const toml = read(config);
const required = new Map([['auth', false], ['auth.email', true], ['auth.sms', false]]);
let section = '';
const repaired = toml.replace(/^\[([^\]\r\n]+)\]|^enable_signup[ \t]*=[ \t]*(true|false)\b/gm,
  (match, header) => {
    if (header) {
      section = header;
      return match;
    }
    if (!required.has(section)) throw Error('Unexpected signup setting in ' + section);
    const enabled = required.get(section);
    required.delete(section);
    return 'enable_signup = ' + enabled;
  });
if (required.size) throw Error('Missing local auth settings');
if (toml !== repaired) writeFileSync(local(config), repaired);
if (!process.env.RETRO_LOCAL_ANON) {
  // The CLI bundles Edge imports before the sanitized browser tree exists.
  // Include only the runtime sources, including the indirect Ferret Life map.
  const deps = ['retro-run-random.js', ...[
    'ferret-life/levels','ferret-life/treasure','ferret-life/visitor','ferret-life/maps',
    'freecell/rules','solitaire/rules','snowbound/slope','plinko/physics',
    'pound_cake/passers','survive-2026/main'
  ].map(name => 'minigame/' + name + '.js')];
  const archive = local('gateway.tar');
  git('archive','--format=tar','--output=' + archive,base,...deps);
  execFileSync('tar',['-xf',archive,'-C',dir]);
  rmSync(archive);
  const migration = 'supabase/migrations/20261117161311_restrict_public_rls_helper_execution.sql';
  const lf = text => text.replaceAll('\r\n','\n');
  const original = lf(git('show',base + ':' + migration));
  const sql = lf(readFileSync(join(import.meta.dirname,'local-rls.sql'),'utf8')) + '\n' + original;
  const current = lf(read(migration));
  if (![original, sql].includes(current)) throw Error('Unexpected local RLS migration');
  if (current === original) writeFileSync(local(migration), sql);
  process.exit(0);
}
const anon = process.env.RETRO_LOCAL_ANON;
if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(anon)) throw Error('Expected local anon JWT');
const claims = JSON.parse(Buffer.from(anon.split('.')[1], 'base64url'));
if (claims.role !== 'anon' || claims.ref || !['supabase-demo','supabase','supabase-local'].includes(claims.iss))
  throw Error('Only local anon keys allowed');
const web = relative(dir, mkdtempSync(local('web-')));
writeFileSync(local(web + '/sdk.js'), sdk);
const files = git('ls-tree', '-r', '--name-only', '-z', base).split('\0').filter(path =>
  /^(?:retro-[^/]+|arcade-[^/]+|style\.css|(?:arcade-app|assets|images|minigame|gamehub)\/.+)$/i.test(path) &&
  /\.(?:css|html|m?js|webp|png|svg|jpe?g|wav|mp[34]|ico|woff2?|json)$/i.test(path) &&
  !/^(arcade-soundtrack-preview|retro-arcade-feedback)\.html$/.test(path) &&
  !/(^|\/)(?:[._]|sw\.js|arcade-sw\.js|install\.js|node_modules)|\.test\.|\.spec\./i.test(path));
const matrix = git('show',base + ':docs/retro-game-hub/xp-integrity.md').split('## Matrix')[1].split('## Evidence')[0];
const routes = [...matrix.matchAll(/^\| \[[^\]]+\]\(\.\.\/\.\.\/([^)]+)\)/gm)];
if (routes.length !== 38 || routes.some(([, path])=>!files.includes(path.split('?')[0])))
  throw Error('Missing game route');
const tar = local('static.tar');
git('archive','--format=tar','--output=' + tar,base,'retro-*','arcade-*','style.css','assets','images','minigame','gamehub');
const src = mkdtempSync(local('src-'));
execFileSync('tar',['-xf',tar,'-C',src]);
let keys = 0;
for (const path of files) {
  let data = readFileSync(join(src,path));
  if (/\.(html|m?js|css|svg|json)$/i.test(path)) {
    data = data.toString().replaceAll('https://' + ref + '.supabase.co', api)
      .replaceAll(ref, pc.split('.')[0])
      .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, token => {
        const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
        if (payload.ref !== ref || payload.role !== 'anon') throw Error(path);
        keys++;
        return anon;
      })
      .replaceAll('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.min.js','/sdk.js')
      .replace(/https?:\/\/(?:[\w-]+\.)*michellew\.io\b/gi,'/__disabled')
      .replace(/<script\b[^>]*\bsrc=["'](?:https?:\/\/|\/portfolio-analytics\.js|\/arcade-app\/install\.js)[^>]*>\s*<\/script>/gi,'')
      .replace(/<link\b[^>]*\brel=["']manifest["'][^>]*>/gi, '')
      .replace(/<body\b[^>]*>/i,'$&<div>LOCAL TEST · Synthetic accounts only</div>');
    if (/supabase\.co\b|serviceWorker\.register|sb_secret_|sb_publishable_/i.test(data) || data.includes(ref))
      throw Error('Isolation check failed in ' + path);
  }
  const output = local(web + '/' + path);
  mkdirSync(dirname(output), {recursive:true});
  writeFileSync(output, data);
}
rmSync(src, {recursive:true});
rmSync(tar);
if (keys !== 5) throw Error('Unexpected client key count');
const common = `bind ${pc}
 @denied not remote_ip ${pc}
 respond @denied 403
 header Cache-Control "private, no-store"
 header X-Robots-Tag "noindex, nofollow"
 header Referrer-Policy no-referrer`;
writeFileSync(local('Caddyfile'), `{
 admin off
 auto_https off
 persist_config off
}
${site} {
 ${common}
 @invalid not method GET HEAD
 respond @invalid 405
 header Content-Security-Policy "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' ${api} ws://${pc}:8444; worker-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'"
 header X-Content-Type-Options nosniff
 root * ./${web}
 file_server
}
${api} {
 ${common}
 @allowed {
  remote_ip ${pc}
  header Origin ${site}
  method GET HEAD POST OPTIONS PATCH PUT DELETE
  path /auth/v1/token /auth/v1/logout /auth/v1/user /rest/v1/* /functions/v1/retro-rewards /realtime/v1/websocket
 }
 handle @allowed {
  reverse_proxy 127.0.0.1:54321 {
   header_up -Cookie
  }
 }
 handle {
  respond 403
 }
}
`);
console.log(web);
