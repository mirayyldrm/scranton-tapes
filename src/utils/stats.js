/**
 * Pure statistics helpers. IMDb-based numbers are computed per Office API entry
 * (`episode.office.key`), so a two-parter that TVMaze splits in two counts only once.
 */

/** Average of the numeric values (null/undefined are ignored). Returns null for no values. */
export function mean(values) {
  const numbers = values.filter((value) => typeof value === 'number' && Number.isFinite(value))
  if (numbers.length === 0) return null
  return numbers.reduce((sum, value) => sum + value, 0) / numbers.length
}

/** Rounds to one decimal place (keeps null). */
export function round1(value) {
  return value === null ? null : Math.round(value * 10) / 10
}

/**
 * One entry per Office API episode: TVMaze halves of a combined two-parter are merged and
 * their TVMaze ratings averaged. `episodes` are the TVMaze episodes that make up the entry.
 * @param {object[]} episodes merged episodes (see mergeOfficeData)
 */
export function officeEntries(episodes) {
  const byKey = new Map()
  for (const episode of episodes) {
    if (!episode.office) continue
    const entry = byKey.get(episode.office.key)
    if (entry) entry.episodes.push(episode)
    else byKey.set(episode.office.key, { ...episode.office, episodes: [episode] })
  }
  return [...byKey.values()].map((entry) => ({
    ...entry,
    tvmazeRating: mean(entry.episodes.map((episode) => episode.rating)),
  }))
}

/**
 * Splits an Office API credit string into names.
 * Only "&" and " and " separate people: commas cannot, because of names like "Victor Nelli, Jr.".
 * @param {string} credit e.g. "Ricky Gervais & Stephen Merchant and Greg Daniels"
 */
export function splitCredits(credit) {
  return String(credit ?? '')
    .split(/\s*&\s*|\s+and\s+/i)
    .map((name) => name.trim())
    .filter(Boolean)
}

/**
 * Groups Office entries by person (writer or director).
 * @param {object[]} entries from officeEntries()
 * @param {'writtenBy'|'directedBy'} field
 * @returns {Array<{ name: string, count: number, averageImdb: number|null, entries: object[] }>}
 */
export function groupByCredit(entries, field) {
  const byName = new Map()
  for (const entry of entries) {
    for (const name of splitCredits(entry[field])) {
      if (!byName.has(name)) byName.set(name, [])
      byName.get(name).push(entry)
    }
  }
  return [...byName.entries()]
    .map(([name, list]) => ({
      name,
      count: list.length,
      averageImdb: mean(list.map((entry) => entry.imdbRating)),
      entries: list,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/**
 * Key numbers for a group of episodes (a season, an era…).
 * @param {object[]} episodes merged episodes
 */
export function summarizeEpisodes(episodes) {
  const entries = officeEntries(episodes)
  const byImdb = [...entries].sort((a, b) => (b.imdbRating ?? 0) - (a.imdbRating ?? 0))
  const byTvmaze = [...episodes].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))

  return {
    episodeCount: episodes.length,
    averageTvmaze: mean(episodes.map((episode) => episode.rating)),
    averageImdb: mean(entries.map((entry) => entry.imdbRating)),
    totalVotes: entries.length ? entries.reduce((sum, entry) => sum + (entry.totalVotes ?? 0), 0) : null,
    /** Best episode by IMDb when Office data is available, otherwise by TVMaze rating. */
    bestEpisode: byImdb[0]?.episodes[0] ?? byTvmaze[0] ?? null,
    bestBy: byImdb.length ? 'imdb' : 'tvmaze',
    entries,
  }
}
