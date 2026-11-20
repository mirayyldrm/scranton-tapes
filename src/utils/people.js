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
 * @returns {{ people: Map<number, object>, guestsByEpisode: Map<number, number> }}
 *   people: personId -> { person, character, characterImage, characters, episodes, firstEpisode, isMainCast }
 *   guestsByEpisode: episodeId -> number of distinct guest people
 */
export function buildGuestIndex(seasons, mainCastIds = new Set()) {
  const raw = new Map()
  const guestsByEpisode = new Map()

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
      guestsByEpisode.set(episode.id, seenInEpisode.size)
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
  return { people, guestsByEpisode }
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
