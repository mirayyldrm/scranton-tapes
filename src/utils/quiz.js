/**
 * Question builders for the Office Olympics. Pure functions: given the same data and
 * random generator they always build the same round.
 */
import { parseTitle } from './matching'
import { pickOne, shuffle } from './random'

const OPTION_COUNT = 4

/** "Dwight Kurt Schrute" -> "Dwight" */
export function firstNameOf(fullName) {
  return String(fullName ?? '').trim().split(/\s+/)[0] ?? ''
}

/**
 * Four answer options for "Who Said It?": the speaker plus three main-cast characters.
 * Only first names are shown, because the two APIs format full names differently
 * ("Dwight Schrute" vs "Dwight Kurt Schrute") and that would give the answer away.
 * @param {string} speaker character name from The Office API
 * @param {string[]} castCharacters character names from the TVMaze cast
 * @param {() => number} rng
 * @returns {{ options: string[], answer: string }}
 */
export function buildWhoSaidItRound(speaker, castCharacters, rng) {
  const answer = firstNameOf(speaker)
  const decoys = [...new Set(castCharacters.map(firstNameOf))].filter(
    (name) => name && name.toLowerCase() !== answer.toLowerCase(),
  )
  const options = shuffle([answer, ...shuffle(decoys, rng).slice(0, OPTION_COUNT - 1)], rng)
  return { options, answer }
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Hides the episode title inside its own summary, so "Guess the Episode" is not a giveaway.
 * "The Dundies" with a summary mentioning "the Dundies" -> "the █████".
 */
export function maskTitle(summary, title) {
  const { base } = parseTitle(title)
  const words = [title.replace(/\s*\(\d+\)\s*$/, ''), ...base.split(' ').filter((word) => word.length > 3)]
  return words.reduce(
    (text, word) => text.replace(new RegExp(`\\b${escapeRegExp(word)}\\b`, 'gi'), '█████'),
    summary,
  )
}

/**
 * One "Guess the Episode" round: a random episode with a summary and four titles from the
 * same season (the right one plus three others).
 * @param {object[]} episodes TVMaze episodes
 * @param {() => number} rng
 * @returns {{ episode: object, clue: string, options: object[] } | null}
 */
export function buildEpisodeRound(episodes, rng) {
  const playable = episodes.filter((episode) => episode.summary && episode.summary.length > 40)
  const episode = pickOne(playable, rng)
  if (!episode) return null

  // Two-parters share a title, so each story ("Niagara (1)" / "(2)") appears at most once.
  const storyOf = (item) => parseTitle(item.name).base
  const usedStories = new Set([storyOf(episode)])
  const decoys = []
  for (const other of shuffle(episodes.filter((item) => item.season === episode.season), rng)) {
    if (decoys.length === OPTION_COUNT - 1) break
    if (usedStories.has(storyOf(other))) continue
    usedStories.add(storyOf(other))
    decoys.push(other)
  }
  const options = shuffle([episode, ...decoys], rng)
  return { episode, clue: maskTitle(episode.summary, episode.name), options }
}
