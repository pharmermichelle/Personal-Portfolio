const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { assets, loaders } = require('./arcade-artwork.json');

const root = resolve(process.argv[2] || resolve(__dirname, '../..'));
for (const { optimized, original, sha256 } of assets) {
  const webp = readFileSync(resolve(root, optimized));
  assert.equal(webp.toString('ascii', 0, 4), 'RIFF', optimized);
  assert.equal(webp.toString('ascii', 8, 12), 'WEBP', optimized);
  assert.equal(createHash('sha256').update(webp).digest('hex'), sha256, optimized);
  // Claws characters use the existing procedural fighter fallback.
  if (original) assert.ok(readFileSync(resolve(root, original)).length > 0, original);
}
for (const { path, baselineSha256 } of loaders) {
  const source = readFileSync(resolve(root, path));
  const hash = createHash('sha256').update(source).digest('hex');
  assert.notEqual(hash, baselineSha256, `Artwork recovery was reverted in ${path}`);
}
console.log(`Verified ${assets.length} WebPs and standalone originals and ${loaders.length} loader files`);
