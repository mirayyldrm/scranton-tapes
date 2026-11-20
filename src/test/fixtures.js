/**
 * Small hand-made test fixtures shaped like the real API data (after our mappers).
 * Used only by tests; the app itself always loads data from the APIs.
 */

/** TVMaze-style episodes of one season, including a two-parter that TVMaze splits in two. */
export const tvmazeSeason3 = [
  { id: 101, name: 'Gay Witch Hunt', season: 3, number: 1, rating: 8.3, airdate: '2006-09-21', summary: 'Michael outs Oscar.' },
  { id: 110, name: 'A Benihana Christmas (1)', season: 3, number: 10, rating: 8.5, airdate: '2006-12-14', summary: 'Carol dumps Michael before the Christmas party.' },
  { id: 111, name: 'A Benihana Christmas (2)', season: 3, number: 11, rating: 8.3, airdate: '2006-12-14', summary: 'Michael and Andy bring waitresses back.' },
  { id: 112, name: 'Back from Vacation', season: 3, number: 12, rating: 8.0, airdate: '2007-01-04', summary: 'Jan returns.' },
]

/** The same season in The Office API: the two-parter is one entry, so numbers drift. */
export const officeSeason3 = [
  { season: 3, episode: 1, title: 'Gay Witch Hunt', imdbRating: 8.9, totalVotes: 4000, directedBy: 'Ken Kwapis', writtenBy: 'Greg Daniels' },
  { season: 3, episode: 10, title: 'A Benihana Christmas', imdbRating: 8.7, totalVotes: 3500, directedBy: 'Harold Ramis', writtenBy: 'Jennifer Celotta' },
  { season: 3, episode: 11, title: 'Back from Vacation', imdbRating: 8.1, totalVotes: 3000, directedBy: 'Julian Farino', writtenBy: 'Justin Spitzer' },
]

/** Builds a merged episode (TVMaze + Office fields) for statistics tests. */
export function mergedEpisode({ id, season = 1, number = id, rating = 8, imdb = 8, votes = 1000, key, director = 'A', writer = 'B', name }) {
  return {
    id,
    name: name ?? `Episode ${id}`,
    season,
    number,
    rating,
    summary: '',
    office: {
      key: key ?? `S${season}-${number}`,
      title: name ?? `Episode ${id}`,
      imdbRating: imdb,
      totalVotes: votes,
      directedBy: director,
      writtenBy: writer,
      combined: false,
    },
  }
}
