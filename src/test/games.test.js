import { describe, expect, it } from 'vitest'
import { decideAward } from '../utils/awards'
import { buildEpisodeRound, buildWhoSaidItRound, firstNameOf, maskTitle } from '../utils/quiz'
import { createRng, shuffle } from '../utils/random'

const CAST = ['Michael Scott', 'Dwight Kurt Schrute', 'Jim Halpert', 'Pam Beesly', 'Stanley Hudson', 'Kevin Malone']

describe('seeded randomness', () => {
  it('repeats exactly for the same seed', () => {
    expect(shuffle([1, 2, 3, 4, 5], createRng(7))).toEqual(shuffle([1, 2, 3, 4, 5], createRng(7)))
  })
  it('stays within [0, 1)', () => {
    const rng = createRng(123)
    for (let index = 0; index < 100; index += 1) {
      const value = rng()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})

describe('Who Said It?', () => {
  it('offers four unique first names including the speaker', () => {
    const { options, answer } = buildWhoSaidItRound('Dwight Schrute', CAST, createRng(1))
    expect(answer).toBe('Dwight')
    expect(options).toHaveLength(4)
    expect(new Set(options).size).toBe(4)
    expect(options).toContain('Dwight')
    expect(options.every((name) => !name.includes(' '))).toBe(true)
  })
  it('extracts first names', () => {
    expect(firstNameOf('Dwight Kurt Schrute')).toBe('Dwight')
  })
})

describe('Guess the Episode', () => {
  const episodes = [
    { id: 1, season: 6, name: 'Niagara (1)', summary: 'Jim and Pam get married at Niagara Falls with the whole office.' },
    { id: 2, season: 6, name: 'Niagara (2)', summary: 'The wedding goes on despite everything that happens on the trip.' },
    { id: 3, season: 6, name: 'Murder', summary: 'Michael distracts the office with a murder mystery game during bad news.' },
    { id: 4, season: 6, name: 'Double Date', summary: 'Michael and Pam\'s mom go on a double date with Jim and Pam tonight.' },
    { id: 5, season: 6, name: 'The Delivery (1)', summary: 'Pam goes into labor and the office supports her through the whole day.' },
    { id: 6, season: 6, name: 'Secret Santa', summary: 'Michael is upset when Andy is chosen as Santa for the holiday party.' },
  ]

  it('builds the same round for the same seed and never shows two parts of one story', () => {
    for (let seed = 0; seed < 25; seed += 1) {
      const round = buildEpisodeRound(episodes, createRng(seed))
      expect(round).toEqual(buildEpisodeRound(episodes, createRng(seed)))
      expect(round.options).toHaveLength(4)
      expect(round.options).toContainEqual(round.episode)
      const niagaras = round.options.filter((option) => option.name.startsWith('Niagara'))
      expect(niagaras.length).toBeLessThanOrEqual(1)
    }
  })

  it('redacts the title inside the summary', () => {
    expect(maskTitle('Michael hosts the annual Dundies at a restaurant.', 'The Dundies')).toBe(
      'Michael hosts the annual █████ at a restaurant.',
    )
  })
})

describe('decideAward', () => {
  it('declares every candidate with the top score a winner (a tie)', () => {
    const ranked = [
      { name: 'Finale', score: 9.8 },
      { name: 'Goodbye, Michael', score: 9.8 },
      { name: 'Stress Relief', score: 9.7 },
      { name: 'Dinner Party', score: 9.5 },
    ]
    const { winners, nominees } = decideAward(ranked)
    expect(winners.map((winner) => winner.name)).toEqual(['Finale', 'Goodbye, Michael'])
    expect(nominees.map((nominee) => nominee.name)).toEqual(['Stress Relief'])
  })

  it('has one winner and two nominees without a tie', () => {
    const { winners, nominees } = decideAward([{ name: 'A', score: 3 }, { name: 'B', score: 2 }, { name: 'C', score: 1 }, { name: 'D', score: 0 }])
    expect(winners).toHaveLength(1)
    expect(nominees.map((nominee) => nominee.name)).toEqual(['B', 'C'])
  })
})
