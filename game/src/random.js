// GELORA SENJA: one job — a tiny seeded RNG so staged shots and replays
// are deterministic. mulberry32, the same shape every past entry used.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an item from a list with the seeded RNG.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
