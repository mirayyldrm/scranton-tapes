import { describe, expect, it } from 'vitest'
import {
  describeCorrelation,
  groupByCredit,
  leaderboard,
  linearFit,
  mean,
  officeEntries,
  pearson,
  splitCredits,
  summarizeEpisodes,
  topTied,
} from '../utils/stats'
import { mergedEpisode } from './fixtures'

describe('mean', () => {
  it('averages numbers and ignores missing values', () => {
    expect(mean([8, null, 9, undefined, 7])).toBe(8)
  })
  it('returns null when there is nothing to average', () => {
    expect(mean([])).toBeNull()
    expect(mean([null])).toBeNull()
  })
})

describe('splitCredits', () => {
  it('splits on "&" and " and "', () => {
    expect(splitCredits('Ricky Gervais & Stephen Merchant and Greg Daniels')).toEqual([
      'Ricky Gervais',
      'Stephen Merchant',
      'Greg Daniels',
    ])
  })
  it('never splits on commas (names like "Victor Nelli, Jr.")', () => {
    expect(splitCredits('Victor Nelli, Jr.')).toEqual(['Victor Nelli, Jr.'])
  })
})

describe('officeEntries', () => {
  it('counts a combined two-parter once and averages its TVMaze ratings', () => {
    const partOne = mergedEpisode({ id: 1, rating: 9.0, key: 'S7-22' })
    const partTwo = mergedEpisode({ id: 2, rating: 8.0, key: 'S7-22' })
    const entries = officeEntries([partOne, partTwo, mergedEpisode({ id: 3 })])
    expect(entries).toHaveLength(2)
    expect(entries[0].tvmazeRating).toBe(8.5)
    expect(entries[0].episodes.map((episode) => episode.id)).toEqual([1, 2])
  })
})

describe('summarizeEpisodes', () => {
  it('averages IMDb per Office entry, not per TVMaze episode', () => {
    const episodes = [
      mergedEpisode({ id: 1, imdb: 10, key: 'two-parter' }),
      mergedEpisode({ id: 2, imdb: 10, key: 'two-parter' }),
      mergedEpisode({ id: 3, imdb: 7 }),
    ]
    const summary = summarizeEpisodes(episodes)
    expect(summary.episodeCount).toBe(3)
    expect(summary.averageImdb).toBe(8.5) // (10 + 7) / 2, not (10 + 10 + 7) / 3
  })

  it('reports every episode that shares the best rating (a tie)', () => {
    const episodes = [
      mergedEpisode({ id: 1, imdb: 9.8, votes: 15000 }),
      mergedEpisode({ id: 2, imdb: 9.8, votes: 12000 }),
      mergedEpisode({ id: 3, imdb: 9.7 }),
    ]
    expect(summarizeEpisodes(episodes).bestEpisodes.map((episode) => episode.id)).toEqual([1, 2])
  })

  it('falls back to TVMaze ratings when no IMDb data is loaded', () => {
    const episodes = [
      { id: 1, season: 1, number: 1, rating: 7.5, office: null },
      { id: 2, season: 1, number: 2, rating: 8.1, office: null },
    ]
    const summary = summarizeEpisodes(episodes)
    expect(summary.bestBy).toBe('tvmaze')
    expect(summary.bestEpisodes.map((episode) => episode.id)).toEqual([2])
    expect(summary.averageImdb).toBeNull()
  })
})

describe('topTied', () => {
  it('returns all items sharing the highest score', () => {
    expect(topTied([{ s: 2 }, { s: 5 }, { s: 5 }, { s: null }], (item) => item.s)).toHaveLength(2)
    expect(topTied([], (item) => item.s)).toEqual([])
  })
})

describe('groupByCredit and leaderboard', () => {
  const entries = officeEntries([
    mergedEpisode({ id: 1, imdb: 9, writer: 'Mindy Kaling' }),
    mergedEpisode({ id: 2, imdb: 8, writer: 'Mindy Kaling & B. J. Novak' }),
    mergedEpisode({ id: 3, imdb: 7, writer: 'Mindy Kaling' }),
    mergedEpisode({ id: 4, imdb: 10, writer: 'B. J. Novak' }),
    mergedEpisode({ id: 5, imdb: 9.9, writer: 'One Hit Wonder' }),
  ])

  it('credits every co-writer of an episode', () => {
    const novak = groupByCredit(entries, 'writtenBy').find((person) => person.name === 'B. J. Novak')
    expect(novak.count).toBe(2)
    expect(novak.averageImdb).toBe(9)
  })

  it('only ranks people with at least the minimum number of episodes', () => {
    const board = leaderboard(entries, 'writtenBy', 3)
    expect(board.map((person) => person.name)).toEqual(['Mindy Kaling'])
    expect(board[0].averageImdb).toBe(8)
  })

  it('sorts qualifying people by average rating', () => {
    expect(leaderboard(entries, 'writtenBy', 2).map((person) => person.name)).toEqual(['B. J. Novak', 'Mindy Kaling'])
  })

  it('shows why the minimum matters: without it, one lucky episode wins', () => {
    expect(leaderboard(entries, 'writtenBy', 1)[0].name).toBe('One Hit Wonder')
  })
})

describe('pearson / linearFit', () => {
  it('is 1 for a perfect positive and -1 for a perfect negative relationship', () => {
    expect(pearson([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(1)
    expect(pearson([1, 2, 3, 4], [8, 6, 4, 2])).toBeCloseTo(-1)
  })

  it('matches a hand-computed value', () => {
    // x = [1,2,3], y = [1,3,2]: cov = 1, var x = 2, var y = 2 -> r = 0.5
    expect(pearson([1, 2, 3], [1, 3, 2])).toBeCloseTo(0.5)
  })

  it('is null when it cannot be computed', () => {
    expect(pearson([1], [1])).toBeNull()
    expect(pearson([1, 1, 1], [1, 2, 3])).toBeNull()
  })

  it('ignores pairs with a missing value', () => {
    expect(pearson([1, 2, null, 3], [2, 4, 100, 6])).toBeCloseTo(1)
  })

  it('fits the least-squares line', () => {
    expect(linearFit([0, 1, 2], [1, 3, 5])).toEqual({ slope: 2, intercept: 1 })
  })

  it('describes the strength in words', () => {
    expect(describeCorrelation(0.79)).toBe('strong positive relationship')
    expect(describeCorrelation(-0.45)).toBe('moderate negative relationship')
    expect(describeCorrelation(null)).toBe('not measurable')
  })
})
