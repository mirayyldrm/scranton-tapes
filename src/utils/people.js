/**
 * Builds an index of everyone who appears in the guest-cast data of all seasons.
 * TVMaze lists main-cast members as guests in some early episodes, so callers pass the
 * main-cast ids to tell employees and visitors apart.
 */
import { RECURRING_MIN_EPISODES } from './constants'

function compareEpisodes(a, b) {
  return a.season - b.season || a.number - b.number
}

/** Picks the character name a person played most often. */
function mostFrequent(names) {
  const counts = new Map()
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

/**
 * @param {Array<Array<{ episode: object, guests: object[] }>>} seasons output of getSeasonGuestCast per season
 * @param {Set<number>} mainCastIds person ids of the main cast
 * @returns {{ people: Map<number, object>, visitorsByEpisode: Map<number, number> }}
 *   people: personId -> { person, character, characterImage, characters, episodes, firstEpisode, isMainCast }
 *   visitorsByEpisode: episodeId -> number of distinct visitors (guests who are not main cast)
 */
export function buildGuestIndex(seasons, mainCastIds = new Set()) {
  const raw = new Map()
  const visitorsByEpisode = new Map()

  for (const season of seasons) {
    for (const { episode, guests } of season) {
      const seenInEpisode = new Set()
      for (const { person, character } of guests) {
        if (!raw.has(person.id)) raw.set(person.id, { person, characterNames: [], characterImages: [], episodes: [] })
        const record = raw.get(person.id)
        record.characterNames.push(character.name)
        if (character.image) record.characterImages.push(character.image)
        // A person playing two characters in one episode still counts as one appearance.
        if (!seenInEpisode.has(person.id)) {
          seenInEpisode.add(person.id)
          record.episodes.push(episode)
        }
      }
      visitorsByEpisode.set(episode.id, [...seenInEpisode].filter((id) => !mainCastIds.has(id)).length)
    }
  }

  const people = new Map()
  for (const [id, record] of raw) {
    const episodes = [...record.episodes].sort(compareEpisodes)
    people.set(id, {
      person: record.person,
      character: mostFrequent(record.characterNames),
      characters: [...new Set(record.characterNames)],
      characterImage: record.characterImages[0] ?? null,
      episodes,
      firstEpisode: episodes[0] ?? null,
      isMainCast: mainCastIds.has(id),
    })
  }
  return { people, visitorsByEpisode }
}

/** Non-main-cast people sorted by number of appearances (most first). */
export function visitorsFrom(guestIndex) {
  return [...guestIndex.people.values()]
    .filter((entry) => !entry.isMainCast)
    .sort((a, b) => b.episodes.length - a.episodes.length || a.person.name.localeCompare(b.person.name))
}

/** Visitors who came back often enough to count as recurring characters. */
export function recurringFrom(guestIndex, minEpisodes = RECURRING_MIN_EPISODES) {
  return visitorsFrom(guestIndex).filter((entry) => entry.episodes.length >= minEpisodes)
}

/** Loose name key: "B. J. Novak" and "B.J. Novak" both become "bjnovak". */
function nameKey(name) {
  return String(name ?? '')
    .normalize('NFKD')
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase()
}

/**
 * Finds a TVMaze person id for a writer/director name (many Office writers also act in it,
 * e.g. Mindy Kaling or B. J. Novak). Returns null when the name is not in the archive.
 * @param {string} name
 * @param {object[]} cast main-cast credits
 * @param {{ people: Map }} [guestIndex]
 */
export function findPersonIdByName(name, cast = [], guestIndex) {
  const key = nameKey(name)
  const castMatch = cast.find((credit) => nameKey(credit.person.name) === key)
  if (castMatch) return castMatch.person.id
  for (const entry of guestIndex?.people.values() ?? []) {
    if (nameKey(entry.person.name) === key) return entry.person.id
  }
  return null
}

/**
 * Link for a writer/director from groupByCredit(): their personnel file if they also appear
 * in the archive, otherwise their highest-rated episode.
 */
export function crewLink(crewMember, cast, guestIndex) {
  const personId = findPersonIdByName(crewMember.name, cast, guestIndex)
  if (personId) return `/people/${personId}`
  const best = [...crewMember.entries].sort((a, b) => b.imdbRating - a.imdbRating || b.totalVotes - a.totalVotes)[0]
  return `/episodes/${best.episodes[0].id}`
}
