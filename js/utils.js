// Small helpers shared by the other files.

// Seeded random numbers, so the flower looks the same every time you load it.
Lily.makeRandom = function (seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

Lily.random = Lily.makeRandom(1203);

// Random number between a and b
Lily.range = function (a, b) {
  return a + (b - a) * Lily.random();
};
