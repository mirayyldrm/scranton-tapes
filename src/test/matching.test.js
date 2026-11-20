import { describe, expect, it } from 'vitest'
import { matchSeasonEpisodes, mergeOfficeData, normalizeTitle, parseTitle } from '../utils/matching'
import { officeSeason3, tvmazeSeason3 } from './fixtures'

describe('parseTitle / normalizeTitle', () => {
  it('lower-cases, removes punctuation and stopwords', () => {
    expect(parseTitle('The Manager and the Salesman')).toEqual({ base: 'manager salesman', part: null })
    expect(parseTitle('Manager and Salesman').base).toBe('manager salesman')
  })

  it('extracts part numbers written in different ways', () => {
    expect(parseTitle('A Benihana Christmas (1)')).toEqual({ base: 'benihana christmas', part: 1 })
    expect(parseTitle('Lecture Circuit: Part 2')).toEqual({ base: 'lecture circuit', part: 2 })
    expect(parseTitle('Niagara (Part 1)')).toEqual({ base: 'niagara', part: 1 })
    expect(parseTitle('Fun Run Part Two')).toEqual({ base: 'fun run', part: 2 })
  })

  it('handles accents, ampersands and dotted abbreviations', () => {
    expect(parseTitle('Café Disco').base).toBe('cafe disco')
    expect(parseTitle('Michael & Dwight').base).toBe(parseTitle('Michael and Dwight').base)
    expect(normalizeTitle('A.A.R.M. (2)')).toBe('r m#2')
  })
})

describe('matchSeasonEpisodes', () => {
  it('matches by title even when episode numbers drift', () => {
    const { matches, unmatchedTv, unmatchedOffice } = matchSeasonEpisodes(tvmazeSeason3, officeSeason3)
    // TVMaze #12 "Back from Vacation" is Office #11
    expect(matches.get(112).office.episode).toBe(11)
    expect(unmatchedTv).toHaveLength(0)
    expect(unmatchedOffice).toHaveLength(0)
  })

  it('links both TVMaze halves of a two-parter to the single combined Office entry', () => {
    const { matches } = matchSeasonEpisodes(tvmazeSeason3, officeSeason3)
    expect(matches.get(110)).toMatchObject({ combined: true, office: { title: 'A Benihana Christmas' } })
    expect(matches.get(111)).toMatchObject({ combined: true, office: { title: 'A Benihana Christmas' } })
  })

  it('keeps separately numbered parts apart when both APIs split them', () => {
    const tv = [
      { id: 1, name: 'Niagara (1)' },
      { id: 2, name: 'Niagara (2)' },
    ]
    const office = [{ title: 'Niagara: Part 1' }, { title: 'Niagara: Part 2' }]
    const { matches } = matchSeasonEpisodes(tv, office)
    expect(matches.get(1)).toMatchObject({ combined: false, office: { title: 'Niagara: Part 1' } })
    expect(matches.get(2)).toMatchObject({ combined: false, office: { title: 'Niagara: Part 2' } })
  })

  it('reports titles that cannot be matched', () => {
    const { unmatchedTv, unmatchedOffice } = matchSeasonEpisodes([{ id: 9, name: 'Totally New' }], [{ title: 'Something Else' }])
    expect(unmatchedTv.map((episode) => episode.id)).toEqual([9])
    expect(unmatchedOffice.map((office) => office.title)).toEqual(['Something Else'])
  })
})

describe('mergeOfficeData', () => {
  it('adds office data with a key per Office entry and leaves missing seasons null', () => {
    const otherSeason = { id: 500, name: 'Pilot', season: 1, number: 1 }
    const merged = mergeOfficeData([...tvmazeSeason3, otherSeason], { 3: officeSeason3 })
    expect(merged.find((episode) => episode.id === 110).office.key).toBe('S3-10')
    expect(merged.find((episode) => episode.id === 111).office.key).toBe('S3-10')
    expect(merged.find((episode) => episode.id === 500).office).toBeNull()
  })
})
