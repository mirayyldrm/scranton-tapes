/**
 * Search, filter and sort helpers for listing pages. All functions are pure:
 * they return new arrays and never mutate their input.
 */
import { COLLECTIONS, MICHAEL_LAST_SEASON } from './constants'

/** Lower-case, accent-free text for forgiving comparisons ("Nuñez" matches "nunez"). */
export function foldText(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

/**
 * True when every word of `query` appears in at least one of `fields`.
 * An empty query matches everything.
 */
export function matchesQuery(fields, query) {
  const words = foldText(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const haystack = foldText(fields.filter(Boolean).join(' '))
  return words.every((word) => haystack.includes(word))
}

/** True when the episode belongs to the collection (title or summary matches its pattern). */
export function isInCollection(episode, collectionId) {
  const collection = COLLECTIONS[collectionId]
  return collection ? collection.pattern.test(`${episode.name} ${episode.summary}`) : false
}

/** Era of a season number: "michael" (1–7) or "after" (8–9). */
export function eraOf(season) {
  return season <= MICHAEL_LAST_SEASON ? 'michael' : 'after'
}

/**
 * Filters episodes by search text (title + summary), season, era and collection.
 * Empty / "all" values mean "no filter".
 * @param {object[]} episodes
 * @param {{ query?: string, season?: number|null, era?: string|null, collection?: string|null }} filters
 */
export function filterEpisodes(episodes, { query = '', season = null, era = null, collection = null } = {}) {
  return episodes.filter(
    (episode) =>
      (!season || episode.season === season) &&
      (!era || eraOf(episode.season) === era) &&
      (!collection || isInCollection(episode, collection)) &&
      matchesQuery([episode.name, episode.summary], query),
  )
}

/** Sort options shown in the UI. `needsImdb` options are hidden when Office data is unavailable. */
export const EPISODE_SORTS = {
  oldest: { label: 'Air date (oldest first)' },
  newest: { label: 'Air date (newest first)' },
  tvmaze: { label: 'TVMaze rating' },
  imdb: { label: 'IMDb rating', needsImdb: true },
}

const byAirOrder = (a, b) => a.season - b.season || a.number - b.number

/** Descending by a numeric value; missing values go last, ties keep air order. */
function byValueDesc(getValue) {
  return (a, b) => {
    const va = getValue(a)
    const vb = getValue(b)
    if (va == null && vb == null) return byAirOrder(a, b)
    if (va == null) return 1
    if (vb == null) return -1
    return vb - va || byAirOrder(a, b)
  }
}

/** Returns a sorted copy of `episodes`. */
export function sortEpisodes(episodes, sortKey = 'oldest') {
  const copy = [...episodes]
  switch (sortKey) {
    case 'newest':
      return copy.sort((a, b) => byAirOrder(b, a))
    case 'tvmaze':
      return copy.sort(byValueDesc((episode) => episode.rating))
    case 'imdb':
      return copy.sort(byValueDesc((episode) => episode.office?.imdbRating))
    default:
      return copy.sort(byAirOrder)
  }
}

/** Reads a positive integer from a URL parameter, or null. */
export function parsePositiveInt(value) {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 ? number : null
}
