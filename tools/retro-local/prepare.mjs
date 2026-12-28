// Local rehearsal only. Materialize the reviewed tree outside both Git and the web root.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, rmSync, mkdtempSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { isIPv4 } from 'node:net';

const [dir, pc, phone] = process.argv.slice(2);
const base = '668deafce67e48cb242250ad004d3ac8b2b067f4';
const root = resolve(import.meta.dirname, '../..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
const lan = ip => isIPv4(ip) && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
if (!lan(pc) || !lan(phone) || pc === phone || !relative(root, resolve(dir)).startsWith('..'))
  throw Error('Use two different private IPv4 addresses and an external work directory');
const site = 'https://' + pc + ':8443', api = 'https://' + pc + ':8444';
const ref = 'dxemotgroklcjsbunspg';
const local = name => join(dir, name);
const read = name => readFileSync(local(name), 'utf8');
const hash = read('password.hash').trim();
if (!/^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(hash)) throw Error('Missing Caddy bcrypt hash');
const sdk = readFileSync(local('sdk.js'));
if (createHash('sha256').update(sdk).digest('hex') !== '9f73dc4c7325b9eca904f9f2798eb7fe96b3caaabcddcf5f4563e90cf52bd835')
  throw Error('Wrong SDK');
const config = 'supabase/config.toml';
const edge = 'supabase/functions/retro-rewards/index.ts';
if (!existsSync(local('prepared'))) {
  const toml = read(config).replace(/^project_id = .*$/m, 'project_id = "retro111isolated"')
    .replace(/^enable_signup = true/gm, 'enable_signup = false')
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
    !read(edge).includes(site) || !read(config).includes('project_id = "retro111isolated"') ||
    !read(config).includes('site_url = "' + site + '"') || !/^enable_signup = false/m.test(read(config)) ||
    /^enable_signup = true/m.test(read(config)) || readdirSync(local('supabase/migrations')).filter(x=>x.endsWith('.sql')).length !== 41)
  throw Error('Review local configuration and candidate version');
if (!process.env.RETRO_LOCAL_ANON) process.exit(0);
const anon = process.env.RETRO_LOCAL_ANON;
if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(anon)) throw Error('Expected local anon JWT');
const claims = JSON.parse(Buffer.from(anon.split('.')[1], 'base64url'));
if (claims.role !== 'anon' || claims.ref || !['supabase-demo','supabase','supabase-local'].includes(claims.iss))
  throw Error('Only local anon keys allowed');
const web = relative(dir, mkdtempSync(local('web-')));
writeFileSync(local(web + '/sdk.js'), sdk);
const files = git('ls-tree', '-r', '--name-only', '-z', base).split('\0').filter(path =>
  /^(?:retro-[^/]+|arcade-[^/]+|style\.css|(?:arcade-app|assets|images|minigame)\/.+)$/i.test(path) &&
  /\.(?:css|html|m?js|webp|png|svg|jpe?g|wav|mp[34]|ico|woff2?|json)$/i.test(path) &&
  !/^(arcade-soundtrack-preview|retro-arcade-feedback)\.html$/.test(path) &&
  !/(^|\/)(?:[._]|sw\.js|arcade-sw\.js|install\.js|node_modules)|\.test\.|\.spec\./i.test(path));
const matrix = git('show',base + ':docs/retro-game-hub/xp-integrity.md').split('## Matrix')[1].split('## Evidence')[0];
const routes = [...matrix.matchAll(/^\| \[[^\]]+\]\(\.\.\/\.\.\/([^)]+)\)/gm)];
if (routes.length !== 38 || routes.some(([, path])=>!files.includes(path.split('?')[0])))
  throw Error('Missing game route');
const tar = local('static.tar');
git('archive','--format=tar','--output=' + tar,base,'retro-*','arcade-*','style.css','assets','images','minigame');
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
if (keys !== 4) throw Error('Unexpected client key count');
const common = `bind ${pc}
 tls site.pem site-key.pem
 @denied not remote_ip ${phone} ${pc}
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
 basic_auth {
  staging ${hash}
 }
 header Content-Security-Policy "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' ${api} wss://${pc}:8444; worker-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
 header X-Content-Type-Options nosniff
 root * ./${web}
 file_server
}
${api} {
 ${common}
 @allowed {
  remote_ip ${phone} ${pc}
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
