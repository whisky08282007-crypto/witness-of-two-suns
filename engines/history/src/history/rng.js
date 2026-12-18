// Small deterministic RNG (mulberry32) whose state can be saved and restored.

export function createRng(seed = 1) {
  let s = (typeof seed === 'string' ? hashString(seed) : seed >>> 0) || 1;
  const rng = {
    next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(a, b) { return a + (b - a) * rng.next(); },
    int(a, b) { return Math.floor(rng.range(a, b + 1)); },
    chance(p) { return rng.next() < p; },
    pick(arr) { return arr[Math.floor(rng.next() * arr.length)]; },
    weighted(items, weightOf) {
      let total = 0;
      for (const it of items) total += Math.max(0, weightOf(it));
      if (total <= 0) return null;
      let r = rng.next() * total;
      for (const it of items) {
        r -= Math.max(0, weightOf(it));
        if (r <= 0) return it;
      }
      return items[items.length - 1];
    },
    // Poisson-ish: number of events for an expected count.
    poisson(lambda) {
      if (lambda <= 0) return 0;
      const L = Math.exp(-Math.min(lambda, 30));
      let k = 0, p = 1;
      do { k++; p *= rng.next(); } while (p > L);
      return k - 1;
    },
    get state() { return s; },
    set state(v) { s = v >>> 0; },
  };
  return rng;
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
