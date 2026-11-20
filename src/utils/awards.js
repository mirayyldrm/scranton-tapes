/**
 * The Dundies, decided by the data. Each award has up to three nominees; the first one wins.
 * IMDb awards are computed per Office API entry, so a two-parter competes as one episode.
 */
import { LEADERBOARD_MIN_EPISODES } from './constants'
import { episodeCode, formatNumber, formatRating } from './format'
import { crewLink } from './people'
import { byImdbRating, leaderboard, officeEntries } from './stats'

const NOMINEES = 3

function crewAward(id, title, description, entries, field, cast, guestIndex) {
  return {
    id,
    title,
    description,
    needsOffice: true,
    nominees: leaderboard(entries, field, LEADERBOARD_MIN_EPISODES)
      .slice(0, NOMINEES)
      .map((person) => ({
        name: person.name,
        to: crewLink(person, cast, guestIndex),
        stat: `IMDb ${formatRating(person.averageImdb)} across ${person.count} episodes`,
      })),
  }
}

/**
 * @param {object} data
 * @param {object[]} data.episodes merged episodes (TVMaze + `office`)
 * @param {{ people: Map, visitorsByEpisode: Map }} [data.guestIndex]
 * @param {object[]} [data.cast]
 * @returns {Array<{ id, title, description, needsOffice, nominees: Array<{ name, to, stat }> }>}
 */
export function computeDundies({ episodes, guestIndex, cast = [] }) {
  const entries = officeEntries(episodes)
  const entryNominee = (entry, stat) => ({
    name: entry.title,
    to: `/episodes/${entry.episodes[0].id}`,
    stat,
  })

  const bestEpisode = {
    id: 'best-episode',
    title: 'Best Episode',
    description: 'Highest IMDb rating',
    needsOffice: true,
    nominees: [...entries]
      .sort(byImdbRating)
      .slice(0, NOMINEES)
      .map((entry) => entryNominee(entry, `IMDb ${formatRating(entry.imdbRating)} · ${formatNumber(entry.totalVotes)} votes`)),
  }

  const fanFavorite = {
    id: 'fan-favorite',
    title: 'Fan Favorite',
    description: 'Most IMDb votes',
    needsOffice: true,
    nominees: [...entries]
      .sort((a, b) => b.totalVotes - a.totalVotes)
      .slice(0, NOMINEES)
      .map((entry) => entryNominee(entry, `${formatNumber(entry.totalVotes)} votes`)),
  }

  const visitorCounts = guestIndex?.visitorsByEpisode ?? new Map()
  const mostVisitors = {
    id: 'most-visitors',
    title: 'Most Visitors',
    description: 'Most guest stars signing the visitors log',
    needsOffice: false,
    nominees: guestIndex
      ? [...episodes]
          .sort((a, b) => (visitorCounts.get(b.id) ?? 0) - (visitorCounts.get(a.id) ?? 0) || a.season - b.season || a.number - b.number)
          .slice(0, NOMINEES)
          .map((episode) => ({
            name: episode.name,
            to: `/episodes/${episode.id}`,
            stat: `${visitorCounts.get(episode.id) ?? 0} visitors · ${episodeCode(episode.season, episode.number)}`,
          }))
      : [],
  }

  return [
    bestEpisode,
    fanFavorite,
    mostVisitors,
    crewAward('best-writer', 'Best Writer', `Highest average IMDb rating (${LEADERBOARD_MIN_EPISODES}+ episodes)`, entries, 'writtenBy', cast, guestIndex),
    crewAward('best-director', 'Best Director', `Highest average IMDb rating (${LEADERBOARD_MIN_EPISODES}+ episodes)`, entries, 'directedBy', cast, guestIndex),
  ]
}
