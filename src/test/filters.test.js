import { describe, expect, it } from 'vitest'
import { eraOf, filterEpisodes, isInCollection, matchesQuery, parsePositiveInt, sortEpisodes } from '../utils/filters'

const episodes = [
  { id: 1, name: 'Halloween', season: 2, number: 5, rating: 8.0, summary: 'Michael has to fire someone by the end of the day.', office: { imdbRating: 8.1 } },
  { id: 2, name: 'Christmas Party', season: 2, number: 10, rating: 8.4, summary: 'Secret Santa goes wrong.', office: { imdbRating: 8.6 } },
  { id: 3, name: 'Costume Contest', season: 7, number: 6, rating: 7.6, summary: 'A halloween costume contest at the office.', office: null },
  { id: 4, name: 'Dwight Christmas', season: 9, number: 9, rating: 8.2, summary: 'Dwight throws a Pennsylvania Dutch Christmas.', office: { imdbRating: 8.3 } },
]

describe('matchesQuery', () => {
  it('requires every word to appear in one of the fields', () => {
    expect(matchesQuery(['Christmas Party', 'Secret Santa goes wrong.'], 'santa christmas')).toBe(true)
    expect(matchesQuery(['Christmas Party'], 'santa')).toBe(false)
  })
  it('ignores case and accents, and an empty query matches everything', () => {
    expect(matchesQuery(['Oscar Nuñez'], 'NUNEZ')).toBe(true)
    expect(matchesQuery(['anything'], '   ')).toBe(true)
  })
})

describe('filterEpisodes', () => {
  it('searches titles and summaries', () => {
    expect(filterEpisodes(episodes, { query: 'fire' }).map((e) => e.id)).toEqual([1])
    expect(filterEpisodes(episodes, { query: 'christmas' }).map((e) => e.id)).toEqual([2, 4])
  })

  it('filters by season and by era', () => {
    expect(filterEpisodes(episodes, { season: 2 }).map((e) => e.id)).toEqual([1, 2])
    expect(filterEpisodes(episodes, { era: 'after' }).map((e) => e.id)).toEqual([4])
    expect(filterEpisodes(episodes, { era: 'michael' })).toHaveLength(3)
  })

  it('filters by collection (title or summary) and combines filters', () => {
    expect(filterEpisodes(episodes, { collection: 'halloween' }).map((e) => e.id)).toEqual([1, 3])
    expect(filterEpisodes(episodes, { collection: 'christmas', era: 'michael' }).map((e) => e.id)).toEqual([2])
  })

  it('never mutates its input', () => {
    const copy = [...episodes]
    filterEpisodes(episodes, { query: 'x' })
    expect(episodes).toEqual(copy)
  })
})

describe('sortEpisodes', () => {
  it('sorts by air order in both directions', () => {
    expect(sortEpisodes(episodes, 'oldest').map((e) => e.id)).toEqual([1, 2, 3, 4])
    expect(sortEpisodes(episodes, 'newest').map((e) => e.id)).toEqual([4, 3, 2, 1])
  })
  it('sorts by rating, with missing IMDb ratings last', () => {
    expect(sortEpisodes(episodes, 'tvmaze').map((e) => e.id)).toEqual([2, 4, 1, 3])
    expect(sortEpisodes(episodes, 'imdb').map((e) => e.id)).toEqual([2, 4, 1, 3])
  })
})

describe('small helpers', () => {
  it('detects collections and eras', () => {
    expect(isInCollection(episodes[2], 'halloween')).toBe(true)
    expect(isInCollection(episodes[2], 'unknown')).toBe(false)
    expect(eraOf(7)).toBe('michael')
    expect(eraOf(8)).toBe('after')
  })
  it('parses positive integers from URL parameters', () => {
    expect(parsePositiveInt('5')).toBe(5)
    expect(parsePositiveInt('0')).toBeNull()
    expect(parsePositiveInt('abc')).toBeNull()
    expect(parsePositiveInt(null)).toBeNull()
  })
})
