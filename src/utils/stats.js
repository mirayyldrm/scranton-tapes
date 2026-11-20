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

/**
 * Sort comparator for Office entries: higher IMDb rating first, then more votes.
 * Only decides the display order; who is "best" is decided by topTied(), so equal
 * ratings are reported as a tie everywhere instead of being broken by votes.
 */
export function byImdbRating(a, b) {
  return (b.imdbRating ?? 0) - (a.imdbRating ?? 0) || (b.totalVotes ?? 0) - (a.totalVotes ?? 0)
}

/**
 * All items that share the highest score (one item normally, several on a tie).
 * Items without a numeric score are ignored.
 * @template T
 * @param {T[]} items
 * @param {(item: T) => number|null|undefined} getScore
 * @returns {T[]}
 */
export function topTied(items, getScore) {
  const scored = items.filter((item) => Number.isFinite(getScore(item)))
  if (scored.length === 0) return []
  const best = Math.max(...scored.map(getScore))
  return scored.filter((item) => getScore(item) === best)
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
  const topImdb = topTied(entries, (entry) => entry.imdbRating).map((entry) => entry.episodes[0])

  return {
    episodeCount: episodes.length,
    averageTvmaze: mean(episodes.map((episode) => episode.rating)),
    averageImdb: mean(entries.map((entry) => entry.imdbRating)),
    totalVotes: entries.length ? entries.reduce((sum, entry) => sum + (entry.totalVotes ?? 0), 0) : null,
    /**
     * Best episode(s) by IMDb when Office data is available, otherwise by TVMaze rating.
     * More than one episode means a tie; pages show all of them.
     */
    bestEpisodes: (topImdb.length ? topImdb : topTied(episodes, (episode) => episode.rating)).sort(
      (a, b) => a.season - b.season || a.number - b.number,
    ),
    bestBy: topImdb.length ? 'imdb' : 'tvmaze',
    entries,
  }
}

/**
 * Pearson correlation coefficient of two equally long number lists (-1 … 1).
 * Returns null when it is undefined (fewer than two pairs, or no variation).
 */
export function pearson(xs, ys) {
  const pairs = xs.map((x, index) => [x, ys[index]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
  if (pairs.length < 2) return null
  const meanX = mean(pairs.map(([x]) => x))
  const meanY = mean(pairs.map(([, y]) => y))
  let covariance = 0
  let varianceX = 0
  let varianceY = 0
  for (const [x, y] of pairs) {
    covariance += (x - meanX) * (y - meanY)
    varianceX += (x - meanX) ** 2
    varianceY += (y - meanY) ** 2
  }
  if (varianceX === 0 || varianceY === 0) return null
  return covariance / Math.sqrt(varianceX * varianceY)
}

/** Least-squares line y = slope·x + intercept (null when undefined). */
export function linearFit(xs, ys) {
  const pairs = xs.map((x, index) => [x, ys[index]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
  if (pairs.length < 2) return null
  const meanX = mean(pairs.map(([x]) => x))
  const meanY = mean(pairs.map(([, y]) => y))
  const denominator = pairs.reduce((sum, [x]) => sum + (x - meanX) ** 2, 0)
  if (denominator === 0) return null
  const slope = pairs.reduce((sum, [x, y]) => sum + (x - meanX) * (y - meanY), 0) / denominator
  return { slope, intercept: meanY - slope * meanX }
}

/** Plain-English strength of a correlation coefficient. */
export function describeCorrelation(r) {
  if (r === null) return 'not measurable'
  const size = Math.abs(r)
  const strength = size >= 0.7 ? 'strong' : size >= 0.4 ? 'moderate' : size >= 0.2 ? 'weak' : 'no clear'
  return `${strength} ${r >= 0 ? 'positive' : 'negative'} relationship`
}

/**
 * Writers or directors ranked by average IMDb rating, keeping only people with at least
 * `minEpisodes` episodes (so one lucky episode cannot top the table).
 * @param {object[]} entries from officeEntries()
 * @param {'writtenBy'|'directedBy'} field
 * @param {number} minEpisodes
 */
export function leaderboard(entries, field, minEpisodes) {
  return groupByCredit(entries, field)
    .filter((person) => person.count >= minEpisodes && person.averageImdb !== null)
    .sort((a, b) => b.averageImdb - a.averageImdb || b.count - a.count || a.name.localeCompare(b.name))
}
