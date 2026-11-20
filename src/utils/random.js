/**
 * Seeded randomness. Games pick questions with a seed that is created in a click handler,
 * so rendering stays pure (the same seed always gives the same round) and tests can
 * reproduce any round exactly.
 */

/**
 * Small, fast pseudo-random generator (mulberry32). Returns numbers in [0, 1).
 * @param {number} seed any integer
 */
export function createRng(seed) {
  let state = seed >>> 0
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Returns a shuffled copy (Fisher–Yates) using the given generator. */
export function shuffle(items, rng) {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(rng() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

/** One random element (undefined for an empty list). */
export function pickOne(items, rng) {
  return items[Math.floor(rng() * items.length)]
}

/** A fresh 32-bit seed. Call it from event handlers, never during render. */
export function newSeed() {
  return Math.floor(Math.random() * 2 ** 32)
}
