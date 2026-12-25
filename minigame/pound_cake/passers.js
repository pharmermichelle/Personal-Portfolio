// Draw gameplay randomness at spawn so taps never shift later passers.
globalThis.cakePasser = random => ({
  sheriff: random() < 0.08,
  speed: 1.6 + random() * 1.4,
  modifier: Math.floor(random() * 15) - 6,
  roll: random() * 100,
  delay: 550 + random() * 700,
});
