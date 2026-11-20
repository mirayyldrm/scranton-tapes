import { describe, expect, it } from 'vitest'
import { buildReelStrip, casinoPool, leverProgress, pickEpisode } from '../utils/casino'
import { createRng } from '../utils/random'
import { countWatched, parseWatched, toggleWatched } from '../utils/watched'

const episode = (id, season, extra = {}) => ({ id, season, number: id, name: `Tape ${id}`, summary: '', office: null, ...extra })

const ARCHIVE = [
  episode(1, 2, { name: 'Halloween', office: { imdbRating: 8.2 } }),
  episode(2, 2, { name: 'Casino Night', office: { imdbRating: 9.3 } }),
  episode(3, 5, { name: 'Stress Relief', office: { imdbRating: 9.6 } }),
  episode(4, 7, { name: 'Christmas Wishes', office: { imdbRating: 7.4 } }),
  episode(5, 8, { name: 'Spooked', summary: 'A Halloween party.', office: { imdbRating: 7.9 } }),
  episode(6, 9, { name: 'Finale (1)', office: null }), // no IMDb data
]

const ids = (episodes) => episodes.map((item) => item.id)

describe('casinoPool filters', () => {
  it('keeps everything without filters', () => {
    expect(casinoPool(ARCHIVE, {})).toHaveLength(ARCHIVE.length)
  })

  it('filters by several seasons at once', () => {
    expect(ids(casinoPool(ARCHIVE, { seasons: [2, 9] }))).toEqual([1, 2, 6])
  })

  it('applies a minimum IMDb rating and leaves out episodes without one', () => {
    expect(ids(casinoPool(ARCHIVE, { minImdb: 8 }))).toEqual([1, 2, 3])
    expect(ids(casinoPool(ARCHIVE, { minImdb: 9.6 }))).toEqual([3])
  })

  it('filters by era', () => {
    expect(ids(casinoPool(ARCHIVE, { era: 'after' }))).toEqual([5, 6])
    expect(ids(casinoPool(ARCHIVE, { era: 'michael' }))).toEqual([1, 2, 3, 4])
  })

  it('filters by collection (title or summary)', () => {
    expect(ids(casinoPool(ARCHIVE, { collection: 'halloween' }))).toEqual([1, 5])
    expect(ids(casinoPool(ARCHIVE, { collection: 'christmas' }))).toEqual([4])
  })

  it('can leave out watched episodes', () => {
    expect(ids(casinoPool(ARCHIVE, { unwatchedOnly: true, watchedIds: [1, 2, 3] }))).toEqual([4, 5, 6])
    expect(casinoPool(ARCHIVE, { unwatchedOnly: false, watchedIds: [1, 2, 3] })).toHaveLength(6)
  })

  it('combines filters', () => {
    expect(ids(casinoPool(ARCHIVE, { seasons: [2, 5, 8], minImdb: 8, era: 'michael', unwatchedOnly: true, watchedIds: [2] }))).toEqual([1, 3])
  })
})

describe('pickEpisode', () => {
  it('gives the same pick for the same seed', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      expect(pickEpisode(ARCHIVE, {}, createRng(seed))).toEqual(pickEpisode(ARCHIVE, {}, createRng(seed)))
    }
  })

  it('only picks from the filtered pool', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const { episode: pick, poolSize } = pickEpisode(ARCHIVE, { seasons: [2] }, createRng(seed))
      expect(pick.season).toBe(2)
      expect(poolSize).toBe(2)
    }
  })

  it('reports an empty pool instead of throwing', () => {
    expect(pickEpisode(ARCHIVE, { minImdb: 9.9 }, createRng(1))).toEqual({ episode: null, poolSize: 0 })
  })

  it('does not repeat the last winner when there is a choice', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      expect(pickEpisode(ARCHIVE, { seasons: [2], avoidId: 1 }, createRng(seed)).episode.id).toBe(2)
    }
  })

  it('still returns the last winner when it is the only tape left', () => {
    expect(pickEpisode(ARCHIVE, { seasons: [5], avoidId: 3 }, createRng(4)).episode.id).toBe(3)
  })
})

describe('buildReelStrip', () => {
  it('always ends on the winner and has the requested length', () => {
    const winner = ARCHIVE[2]
    const strip = buildReelStrip(ARCHIVE, winner, createRng(9), 14)
    expect(strip).toHaveLength(14)
    expect(strip.at(-1)).toBe(winner)
    expect(strip.every((item) => ARCHIVE.includes(item))).toBe(true)
  })

  it('deals through the whole pool before repeating a tape', () => {
    const strip = buildReelStrip(ARCHIVE, ARCHIVE[0], createRng(3), 7)
    expect(new Set(strip.slice(0, 6)).size).toBe(6)
  })

  it('works with a single-tape pool', () => {
    const strip = buildReelStrip([ARCHIVE[1]], ARCHIVE[1], createRng(2), 5)
    expect(strip).toEqual(Array(5).fill(ARCHIVE[1]))
  })
})

describe('leverProgress', () => {
  it('is the dragged fraction of the lever travel, clamped to 0–1', () => {
    expect(leverProgress(100, 100, 80)).toBe(0)
    expect(leverProgress(100, 160, 80)).toBe(0.75)
    expect(leverProgress(100, 400, 80)).toBe(1)
    expect(leverProgress(100, 40, 80)).toBe(0) // dragging up does nothing
    expect(leverProgress(100, 160, 0)).toBe(0)
  })
})

describe('watched list', () => {
  it('cleans up stored ids', () => {
    expect(parseWatched([3, 3, -1, 'x', 2.5, 7])).toEqual([3, 7])
    expect(parseWatched('nope')).toEqual([])
  })

  it('toggles an id on and off', () => {
    expect(toggleWatched([1, 2], 3)).toEqual([1, 2, 3])
    expect(toggleWatched([1, 2, 3], 2)).toEqual([1, 3])
  })

  it('counts only ids that exist in the archive', () => {
    expect(countWatched([1, 2, 999], ARCHIVE)).toBe(2)
    expect(countWatched([], ARCHIVE)).toBe(0)
  })
})
