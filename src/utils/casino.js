/**
 * Casino Night roulette: picks tonight's episode from the archive. Pure functions with an
 * injected random generator (utils/random.js), so every spin can be reproduced in tests.
 */
import { eraOf, isInCollection } from './filters'
import { pickOne, shuffle } from './random'

/** How far (0–1) the lever must be dragged down before letting go spins the reels. */
export const LEVER_PULL_THRESHOLD = 0.75

/**
 * @typedef {object} CasinoFilters
 * @property {number[]} [seasons]       allowed seasons; empty = all
 * @property {number|null} [minImdb]    minimum IMDb rating; episodes without one are left out
 * @property {'michael'|'after'|null} [era]
 * @property {string|null} [collection] e.g. 'halloween'
 * @property {boolean} [unwatchedOnly]
 * @property {number[]} [watchedIds]    TVMaze ids marked as watched
 * @property {number|null} [avoidId]    last winner, skipped when there is anything else to pick
 */

/** Episodes that satisfy every filter (avoidId is not a filter, see pickEpisode). */
export function casinoPool(episodes, { seasons = [], minImdb = null, era = null, collection = null, unwatchedOnly = false, watchedIds = [] } = {}) {
  const watched = new Set(watchedIds)
  return episodes.filter(
    (episode) =>
      (seasons.length === 0 || seasons.includes(episode.season)) &&
      (minImdb == null || (episode.office?.imdbRating ?? -Infinity) >= minImdb) &&
      (!era || eraOf(episode.season) === era) &&
      (!collection || isInCollection(episode, collection)) &&
      (!unwatchedOnly || !watched.has(episode.id)),
  )
}

/**
 * Picks one episode for tonight.
 * "Spin again" passes the previous winner as `avoidId`, so the same tape does not come up
 * twice in a row, unless it is the only one that fits.
 * @param {object[]} episodes merged archive episodes
 * @param {CasinoFilters} filters
 * @param {() => number} rng
 * @returns {{ episode: object|null, poolSize: number }}
 */
export function pickEpisode(episodes, filters, rng) {
  const pool = casinoPool(episodes, filters)
  if (pool.length === 0) return { episode: null, poolSize: 0 }
  const others = filters.avoidId == null ? pool : pool.filter((episode) => episode.id !== filters.avoidId)
  return { episode: pickOne(others.length > 0 ? others : pool, rng), poolSize: pool.length }
}

/**
 * The strip of symbols a reel scrolls through: random tapes from the pool, always ending
 * on the winner (the reel stops on the last item).
 */
export function buildReelStrip(pool, winner, rng, length = 14) {
  const fillers = []
  let deck = []
  while (fillers.length < length - 1 && pool.length > 0) {
    if (deck.length === 0) deck = shuffle(pool, rng) // deal through the pool before repeating
    fillers.push(deck.pop())
  }
  return [...fillers, winner]
}

/** Lever drag distance as a fraction of its travel, clamped to 0–1 (dragging up counts as 0). */
export function leverProgress(startY, currentY, travel) {
  if (!(travel > 0)) return 0
  return Math.min(1, Math.max(0, (currentY - startY) / travel))
}
