import { describe, expect, it } from 'vitest'
import {
  clearAlong,
  clearCircle,
  clearedPercent,
  createSmokeGrid,
  diffuseSmoke,
  formatDrillTime,
  parseBestTimes,
  smokeTotal,
  updateBest,
  valueNoise,
} from '../utils/smoke'

describe('smoke grid', () => {
  it('starts full and reports 0% cleared', () => {
    const grid = createSmokeGrid(4, 3)
    expect(grid).toHaveLength(12)
    expect(smokeTotal(grid)).toBe(12)
    expect(clearedPercent(grid, 12)).toBe(0)
  })

  it('reports the cleared share in percent', () => {
    const grid = new Float32Array([0, 0, 1, 1])
    expect(clearedPercent(grid, 4)).toBe(50)
  })
})

describe('diffuseSmoke', () => {
  it('keeps the total amount of smoke', () => {
    const grid = new Float32Array([1, 0, 0, 0, 0.5, 0, 0, 0, 1])
    const next = diffuseSmoke(grid, 3, 3, 0.8)
    expect(smokeTotal(next)).toBeCloseTo(smokeTotal(grid), 5)
  })

  it('lets smoke drift from thick cells into cleared ones', () => {
    const grid = new Float32Array([1, 0, 1])
    const next = diffuseSmoke(grid, 3, 1, 0.5)
    expect(next[1]).toBeGreaterThan(0)
    expect(next[0]).toBeLessThan(1)
  })

  it('leaves an even grid unchanged', () => {
    expect(Array.from(diffuseSmoke(createSmokeGrid(3, 3, 0.4), 3, 3, 1))).toEqual(Array(9).fill(Math.fround(0.4)))
  })
})

describe('clearing', () => {
  it('clears a soft circle and leaves cells outside it alone', () => {
    const grid = createSmokeGrid(9, 9)
    const result = clearCircle(grid, 9, 9, 4.5, 4.5, 2, 1)
    expect(result[4 * 9 + 4]).toBeLessThan(0.3) // centre
    expect(result[0]).toBe(1) // far corner
    expect(smokeTotal(grid)).toBe(81) // input untouched
  })

  it('clears along a fast drag without gaps', () => {
    const result = clearAlong(createSmokeGrid(20, 3), 20, 3, { x: 1.5, y: 1.5 }, { x: 18.5, y: 1.5 }, 2, 1)
    for (let x = 2; x <= 17; x += 1) expect(result[20 + x]).toBeLessThan(0.5)
  })
})

describe('valueNoise', () => {
  it('is deterministic and stays in [0, 1)', () => {
    for (let index = 0; index < 200; index += 1) {
      const x = index * 0.37
      const y = index * 0.61
      const value = valueNoise(x, y)
      expect(value).toBe(valueNoise(x, y))
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('changes smoothly between nearby points', () => {
    expect(Math.abs(valueNoise(3.2, 7.1) - valueNoise(3.21, 7.1))).toBeLessThan(0.05)
  })
})

describe('best times', () => {
  it('keeps separate records for camera and mouse/keyboard runs', () => {
    let best = parseBestTimes(undefined)
    let result = updateBest(best, 'camera', 42_000)
    expect(result.isRecord).toBe(true)
    best = result.best
    result = updateBest(best, 'camera', 50_000)
    expect(result).toEqual({ best, isRecord: false })
    result = updateBest(best, 'pointer', 60_000)
    expect(result.best).toEqual({ camera: 42_000, pointer: 60_000 })
  })

  it('cleans up stored values', () => {
    expect(parseBestTimes({ camera: -5, pointer: 'fast' })).toEqual({ camera: null, pointer: null })
  })

  it('formats drill times', () => {
    expect(formatDrillTime(42_300)).toBe('0:42.3')
    expect(formatDrillTime(83_050)).toBe('1:23.0')
  })
})
