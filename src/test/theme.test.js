import { describe, expect, it } from 'vitest'
import { buildAnnouncements, formatCounter, parseCount, TICKER_CLOSING, TICKER_OPENING } from '../utils/infinity'
import { migrateThemePreference, nextTheme, resolveTheme } from '../utils/theme'

describe('resolveTheme', () => {
  it('keeps the three known themes and falls back to the office look', () => {
    expect(resolveTheme('infinity')).toBe('infinity')
    expect(resolveTheme('halloween')).toBe('halloween')
    expect(resolveTheme('stamford')).toBe('office')
    expect(resolveTheme(undefined)).toBe('office')
  })
})

describe('nextTheme', () => {
  it('switches between themes so only one is ever active', () => {
    expect(nextTheme('office', 'halloween')).toBe('halloween')
    expect(nextTheme('halloween', 'infinity')).toBe('infinity')
    expect(nextTheme('infinity', 'halloween')).toBe('halloween')
  })

  it('turns the active theme off again', () => {
    expect(nextTheme('infinity', 'infinity')).toBe('office')
    expect(nextTheme('halloween', 'halloween')).toBe('office')
  })
})

describe('migrateThemePreference', () => {
  it('upgrades the old boolean Halloween switch', () => {
    expect(migrateThemePreference(null, 'true')).toBe('halloween')
    expect(migrateThemePreference(null, 'false')).toBe('office')
  })

  it('prefers a theme already saved under the new key', () => {
    expect(migrateThemePreference('"infinity"', 'true')).toBe('infinity')
  })

  it('survives missing or corrupted values', () => {
    expect(migrateThemePreference(null, null)).toBe('office')
    expect(migrateThemePreference('{oops', 'not json')).toBe('office')
    expect(migrateThemePreference('"neon"', null)).toBe('office')
  })
})

describe('visitor counter', () => {
  it('pads the count with zeros like an odometer', () => {
    expect(formatCounter(42)).toEqual(['0', '0', '0', '0', '4', '2'])
    expect(formatCounter(7, 3).join('')).toBe('007')
  })

  it('keeps every digit of a count larger than the padding', () => {
    expect(formatCounter(1234567, 6).join('')).toBe('1234567')
  })

  it('treats corrupted stored counts as zero', () => {
    expect(parseCount(-3)).toBe(0)
    expect(parseCount('12')).toBe(0)
    expect(parseCount(2.5)).toBe(0)
    expect(parseCount(12)).toBe(12)
  })
})

describe('buildAnnouncements', () => {
  it('turns cached archive facts into news lines between the fixed opening and closing', () => {
    const episodes = [
      { season: 1, number: 1, rating: 8, runtime: 30 },
      { season: 1, number: 2, rating: 9, runtime: 30 },
    ]
    const lines = buildAnnouncements({ episodes, seasons: [{}, {}] })
    expect(lines[0]).toBe(TICKER_OPENING)
    expect(lines.at(-1)).toBe(TICKER_CLOSING)
    expect(lines).toContain('The archive holds 2 episodes.')
    expect(lines).toContain('2 fiscal years are on file in the records room.')
    expect(lines.some((line) => line.startsWith('FACT:'))).toBe(false)
  })

  it('still has something to say before any data is cached', () => {
    expect(buildAnnouncements({})).toEqual([TICKER_OPENING, TICKER_CLOSING])
  })
})
