/**
 * The Dundies, decided by the data.
 * Every award ranks its candidates by a numeric `score`. Everyone sharing the top score
 * wins (a tie shows several winners); the next ones are listed as nominees.
 * IMDb awards are computed per Office API entry, so a two-parter competes as one episode.
 */
import { LEADERBOARD_MIN_EPISODES } from './constants'
import { episodeCode, formatNumber, formatRating } from './format'
import { crewLink } from './people'
import { byImdbRating, leaderboard, officeEntries, topTied } from './stats'

const NOMINEES = 3

/**
 * Splits ranked candidates into winners (all tied for the top score) and other nominees.
 * @param {Array<{ name: string, to: string, stat: string, score: number }>} ranked best first
 */
export function decideAward(ranked) {
  const winners = topTied(ranked, (candidate) => candidate.score)
  return { winners, nominees: ranked.slice(winners.length, Math.max(NOMINEES, winners.length)) }
}

function award(id, title, description, needsOffice, ranked) {
  return { id, title, description, needsOffice, ...decideAward(ranked) }
}

function crewAward(id, title, entries, field, cast, guestIndex) {
  const ranked = leaderboard(entries, field, LEADERBOARD_MIN_EPISODES).map((person) => ({
    name: person.name,
    to: crewLink(person, cast, guestIndex),
    stat: `IMDb ${formatRating(person.averageImdb)} across ${person.count} episodes`,
    score: person.averageImdb,
  }))
  return award(id, title, `Highest average IMDb rating (${LEADERBOARD_MIN_EPISODES}+ episodes)`, true, ranked)
}

/**
 * @param {object} data
 * @param {object[]} data.episodes merged episodes (TVMaze + `office`)
 * @param {{ people: Map, visitorsByEpisode: Map }} [data.guestIndex]
 * @param {object[]} [data.cast]
 * @returns {Array<{ id, title, description, needsOffice, winners: object[], nominees: object[] }>}
 *   winners/nominees: { name, to, stat, score }
 */
export function computeDundies({ episodes, guestIndex, cast = [] }) {
  const entries = officeEntries(episodes)
  const entryCandidate = (entry, stat, score) => ({ name: entry.title, to: `/episodes/${entry.episodes[0].id}`, stat, score })

  const bestEpisode = award(
    'best-episode',
    'Best Episode',
    'Highest IMDb rating',
    true,
    [...entries]
      .sort(byImdbRating)
      .map((entry) => entryCandidate(entry, `IMDb ${formatRating(entry.imdbRating)} · ${formatNumber(entry.totalVotes)} votes`, entry.imdbRating)),
  )

  const fanFavorite = award(
    'fan-favorite',
    'Fan Favorite',
    'Most IMDb votes',
    true,
    [...entries]
      .sort((a, b) => b.totalVotes - a.totalVotes)
      .map((entry) => entryCandidate(entry, `${formatNumber(entry.totalVotes)} votes`, entry.totalVotes)),
  )

  const visitorCounts = guestIndex?.visitorsByEpisode ?? new Map()
  const visitorsOf = (episode) => visitorCounts.get(episode.id) ?? 0
  const mostVisitors = award(
    'most-visitors',
    'Most Visitors',
    'Most guest stars signing the visitors log',
    false,
    guestIndex
      ? [...episodes]
          .sort((a, b) => visitorsOf(b) - visitorsOf(a) || a.season - b.season || a.number - b.number)
          .map((episode) => ({
            name: episode.name,
            to: `/episodes/${episode.id}`,
            stat: `${visitorsOf(episode)} visitors · ${episodeCode(episode.season, episode.number)}`,
            score: visitorsOf(episode),
          }))
      : [],
  )

  return [
    bestEpisode,
    fanFavorite,
    mostVisitors,
    crewAward('best-writer', 'Best Writer', entries, 'writtenBy', cast, guestIndex),
    crewAward('best-director', 'Best Director', entries, 'directedBy', cast, guestIndex),
  ]
}
