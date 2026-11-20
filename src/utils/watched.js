/**
 * "Watched" list helpers. The list is an array of TVMaze episode ids kept in localStorage
 * (services/watchedStore.js); these pure functions validate and update it.
 */

/** Stored value → unique positive integer ids (anything else is dropped). */
export function parseWatched(value) {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((id) => Number.isInteger(id) && id > 0))]
}

/** Adds the id if it is missing, removes it if it is there. Returns a new array. */
export function toggleWatched(ids, id) {
  return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]
}

/**
 * How many of the archive's episodes are marked as watched. Ids that are not in the
 * archive (e.g. left over from hand-edited storage) are not counted.
 */
export function countWatched(ids, episodes) {
  const watched = new Set(ids)
  return episodes.reduce((count, episode) => count + (watched.has(episode.id) ? 1 : 0), 0)
}
