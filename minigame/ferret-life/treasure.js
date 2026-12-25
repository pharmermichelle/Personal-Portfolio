import { TILE_SIZE } from './maps.js';
export const treasureTypes = ['apple','yarn','coin'];
export const MAX_ITEMS = 14;

export function place(collectibles, player, sites, random, requestedType) {
  if (collectibles.length >= MAX_ITEMS) return;
  const available = sites.filter(site =>
    !collectibles.some(item => Math.hypot(item.x - site.x, item.y - site.y) < TILE_SIZE));
  if (!available.length) return;
  // Prefer separated sites, but keep narrow rooms playable as the board fills.
  const spaced = available.filter(site =>
    Math.hypot(player.x - site.x, player.y - site.y) >= TILE_SIZE &&
    collectibles.every(item => Math.hypot(item.x - site.x, item.y - site.y) >= TILE_SIZE * 1.5));
  const pool = spaced.length ? spaced : available;
  const counts = {apple:0,yarn:0,coin:0};
  for (const item of collectibles) counts[item.type]++;
  const least = Math.min(...Object.values(counts));
  const choices = treasureTypes.filter(type => counts[type] === least);
  const type = requestedType ?? choices[Math.floor(random() * choices.length)];
  const site = pool[Math.floor(random() * pool.length)];
  collectibles.push({ ...site, type });
}
