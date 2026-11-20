/**
 * Dwight-style "FACT:" lines shown while something loads.
 * General facts are always available; archive facts use real numbers from data that is
 * already cached (e.g. "FACT: The archive holds 202 episodes.").
 */
import { byImdbRating, mean, officeEntries, topTied } from './stats'
import { mergeOfficeData } from './matching'
import { formatRating } from './format'

export const GENERAL_FACTS = [
  'FACT: A loading bar is just a progress report that refuses to be rushed.',
  'FACT: Every tape is labelled. Unlabelled tapes are a fire hazard.',
  'FACT: The best assistant (to the) regional manager never waits for a spinner. He waits beside it.',
  'FACT: Paper is the most reliable storage medium ever invented. Ask any paper company.',
  'FACT: A good archive is organized by date, by season and by threat level.',
  'FACT: The camera is always rolling. That is what makes it a documentary.',
]

/**
 * @param {object} cached data already in the cache (any key may be missing)
 * @param {object[]} [cached.episodes]
 * @param {object[]} [cached.cast]
 * @param {object[]} [cached.seasons]
 * @param {Record<number, object[]>} [cached.officeBySeason]
 * @returns {string[]}
 */
export function buildArchiveFacts({ episodes, cast, seasons, officeBySeason } = {}) {
  const facts = []
  if (episodes?.length) {
    facts.push(`FACT: The archive holds ${episodes.length} episodes.`)
    const minutes = episodes.reduce((sum, episode) => sum + (episode.runtime ?? 0), 0)
    if (minutes) facts.push(`FACT: Watching every tape back to back takes about ${Math.round(minutes / 60)} hours.`)
    facts.push(`FACT: The average TVMaze rating across all tapes is ${formatRating(mean(episodes.map((e) => e.rating)))}.`)
  }
  if (seasons?.length) facts.push(`FACT: ${seasons.length} fiscal years are on file in the records room.`)
  if (cast?.length) facts.push(`FACT: ${cast.length} employees carry a Dunder Mifflin staff badge.`)
  if (episodes?.length && officeBySeason && Object.keys(officeBySeason).length) {
    const entries = officeEntries(mergeOfficeData(episodes, officeBySeason)).sort(byImdbRating)
    const best = topTied(entries, (entry) => entry.imdbRating)
    if (best.length === 1) {
      facts.push(`FACT: The highest-rated tape, "${best[0].title}", scores ${formatRating(best[0].imdbRating)} on IMDb.`)
    } else if (best.length > 1) {
      const titles = best.map((entry) => `"${entry.title}"`).join(' and ')
      facts.push(`FACT: It's a tie. ${titles} share the top IMDb score of ${formatRating(best[0].imdbRating)}.`)
    }
  }
  return facts
}
