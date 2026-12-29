// Run from a clean repository root. Never upload the working tree.
import { execFileSync } from 'node:child_process';
import { readFileSync, renameSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

if (process.env.WORKERS_CI === '1' || process.env.WORKERS_CI_BRANCH) throw Error('Manual local builds only');
const out = 'cloudflare-dist.partial';
const paths = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0');
const files = paths.filter(path => {
  if (path.includes('/') && !/^(arcade-app|assets|gaming\/client-sites|gaming\/projects|images|live-ops|videos|minigame|mod-toolkit|privacy-policies-apps|projects|sharktoothify)\b/.test(path)) return false;
  if (/(^|\/)([._]|node_modules\/|netlify\/)|\.test\.|\.spec\./.test(path)) return false;
  if (path.endsWith('.json')) return /^(resume-master-data|projects\/clearledger\/app\/(sample|template)|minigame\/Revive-nature\/(plants|biomes))\.json$/.test(path);
  if (path.endsWith('.pdf')) return /^(gaming\/client-sites\/wastelens\/|images\/(Michelle Waite Resume - 8_25|Michelle_Waite_(Community_Resume_2|Resume_Live-Ops))\.pdf$)/.test(path);
  return /\.(html|css|m?js|png|webp|jpg|svg|wav|mp4|ico|webmanifest)$/i.test(path)
    || ['ads.txt','robots.txt','sitemap.xml','sharktoothify/robots.txt','sharktoothify/SharkToothIdentifier.jsx'].includes(path);
});
if (files.length + 1 > 20000) throw Error('Review Free asset count');
const rules = [];
mkdirSync(out); // Fail on stale output. Use a fresh checkout for each build.
for (const path of files) {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.size > 25 * 1024 ** 2) throw Error(path);
  const dest = out + '/' + path;
  mkdirSync(dirname(dest), { recursive: true });
  if (/(^|\/)(sw|arcade-sw|daycurrent-worker)\.js$/.test(path)) continue;
  writeFileSync(dest, isolate(path));
  if (!path.endsWith('.html')) continue;
  const url = '/' + path.split('/').map(encodeURIComponent).join('/');
  rules.push(url.slice(0,-5) + ' ' + url + ' 200');
  if (url.endsWith('/index.html')) {
    const dir = url.slice(0,-10);
    rules.push(dir + ' ' + url + ' 200');
    if (dir !== '/') rules.push(dir.slice(0,-1) + ' ' + dir + ' 301');
  }
}
writeFileSync(out + '/_redirects', rules.join('\n') + '\n');

// Guest-only staging. No backend, remote SDK, worker installation or form submission.
function isolate(path) {
  if (!/\.(html|m?js|jsx|css|json|webmanifest|xml|txt)$/.test(path)) return readFileSync(path);
  let content = readFileSync(path, 'utf8')
    .replace(/https?:\/\/(?:[\w-]+\.)*(?:michellew\.io|supabase\.co)\b/gi, '/__disabled')
    .replace(/michellew[.]io/gi, 'staging.invalid')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, 'disabled')
    .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/[^"'\s]+/g, '/__disabled/sdk.js');
  if (path === 'retro-game-hub.html') {
    content = content.replace('id="auth-modal"', 'id="auth-modal" inert style="display:none!important"')
      .replace(/<input id="auth-(email|password)"/g, '$& disabled');
  }
  if (path.endsWith('.html')) {
    content = content.replace(/<head\b[^>]*>/i, '$&<meta name="referrer" content="no-referrer">')
      .replace(/<body\b[^>]*>/i, '$&<div style="background:#241236;color:white;text-align:center">STAGING · Guest only · No real accounts or personal data</div>');
  }
  if (/supabase\.co\b|michellew\.io\b|eyJ[\w-]+\.[\w-]+\.[\w-]+/i.test(content)) throw Error('Review staging reference in ' + path);
  return content;
}

writeFileSync(out + '/_headers', `/*
  Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self'; worker-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; manifest-src 'none'
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
`);
renameSync(out, 'cloudflare-guest');
