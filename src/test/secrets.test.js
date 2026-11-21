import { describe, expect, it } from 'vitest'
import { countFound, markSecret, parseFound, SECRET_IDS, SECRETS } from '../utils/secrets'

describe('SECRETS', () => {
  it('lists the seven secrets once each, every one with a title and a hint', () => {
    expect(SECRET_IDS).toEqual(['fire-drill', 'casino', 'infinity', 'parkour', 'wuphf', 'jello', 'dundies'])
    for (const secret of SECRETS) {
      expect(secret.title).toBeTruthy()
      expect(secret.hint).toBeTruthy()
      if (secret.link) expect(secret.link.to).toMatch(/^[/#]/)
    }
  })
})

describe('parseFound', () => {
  it('keeps known ids once each and drops everything else', () => {
    expect(parseFound(['casino', 'wuphf', 'casino', 'stamford-merger', 42, null])).toEqual(['casino', 'wuphf'])
  })

  it('turns missing or corrupted data into an empty list', () => {
    expect(parseFound(undefined)).toEqual([])
    expect(parseFound('casino')).toEqual([])
    expect(parseFound({ casino: true })).toEqual([])
  })
})

describe('markSecret', () => {
  it('adds a new secret at the end', () => {
    expect(markSecret(['casino'], 'parkour')).toEqual(['casino', 'parkour'])
  })

  it('returns the same array when nothing changes, so nothing is saved again', () => {
    const found = ['casino']
    expect(markSecret(found, 'casino')).toBe(found)
    expect(markSecret(found, 'not-a-secret')).toBe(found)
  })
})

describe('countFound', () => {
  it('counts each known secret once', () => {
    expect(countFound([])).toBe(0)
    expect(countFound(['casino', 'casino', 'jello', 'old-secret'])).toBe(2)
    expect(countFound(SECRET_IDS)).toBe(SECRETS.length)
  })
})
