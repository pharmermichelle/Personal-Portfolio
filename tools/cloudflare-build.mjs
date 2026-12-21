// Run from a clean repository root. Never upload the working tree.
import { execFileSync } from 'node:child_process';
import { copyFileSync, lstatSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const out = 'cloudflare-dist';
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
  copyFileSync(path, dest);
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
console.log(files.length, 'assets,', rules.length, 'routing rules');
