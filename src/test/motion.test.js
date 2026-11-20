import { describe, expect, it } from 'vitest'
import { describeMediaError, isCameraSupported } from '../utils/media'
import { applyMotionToGrid, dilate, erode, frameDiff, mirrorX, motionRatio, threshold, toGrayscale } from '../utils/motion'

/** Builds a width × height mask from rows of '#' (motion) and '.' (still). */
function maskFrom(rows) {
  return Uint8Array.from(rows.join('').split(''), (char) => (char === '#' ? 1 : 0))
}
const toRows = (mask, width) => Array.from({ length: mask.length / width }, (_, y) =>
  Array.from(mask.slice(y * width, (y + 1) * width), (value) => (value ? '#' : '.')).join(''),
)

describe('toGrayscale', () => {
  it('converts RGBA pixels with the Rec. 601 weights', () => {
    const rgba = Uint8ClampedArray.from([
      255, 255, 255, 255, // white
      0, 0, 0, 255, // black
      255, 0, 0, 255, // red
      0, 255, 0, 255, // green
      0, 0, 255, 255, // blue
    ])
    expect(Array.from(toGrayscale(rgba, 5, 1))).toEqual([255, 0, 76, 149, 28])
  })

  it('ignores the alpha channel', () => {
    expect(toGrayscale(Uint8ClampedArray.from([100, 100, 100, 0]), 1, 1)[0]).toBe(100)
  })
})

describe('mirrorX', () => {
  it('flips every row left to right without touching the input', () => {
    const gray = Uint8ClampedArray.from([1, 2, 3, 4, 5, 6])
    expect(Array.from(mirrorX(gray, 3, 2))).toEqual([3, 2, 1, 6, 5, 4])
    expect(Array.from(gray)).toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('frameDiff + threshold', () => {
  it('marks only pixels that changed more than the limit', () => {
    const previous = Uint8ClampedArray.from([10, 10, 200, 50])
    const current = Uint8ClampedArray.from([12, 90, 20, 50])
    const diff = frameDiff(previous, current)
    expect(Array.from(diff)).toEqual([2, 80, 180, 0])
    expect(Array.from(threshold(diff, 26))).toEqual([0, 1, 1, 0])
  })
})

describe('erode / dilate (3×3)', () => {
  it('erosion deletes a single noise pixel', () => {
    const noise = maskFrom(['.....', '..#..', '.....'])
    expect(motionRatio(erode(noise, 5, 3))).toBe(0)
  })

  it('opening (erode, then dilate) removes noise but keeps a real 3×3 blob', () => {
    const mask = maskFrom([
      '#......',
      '.......',
      '...###.',
      '...###.',
      '...###.',
      '.......',
    ])
    const opened = dilate(erode(mask, 7, 6), 7, 6)
    expect(toRows(opened, 7)).toEqual([
      '.......',
      '.......',
      '...###.',
      '...###.',
      '...###.',
      '.......',
    ])
  })

  it('dilation grows a pixel into a 3×3 square', () => {
    const grown = dilate(maskFrom(['.....', '..#..', '.....']), 5, 3)
    expect(toRows(grown, 5)).toEqual(['.###.', '.###.', '.###.'])
  })
})

describe('applyMotionToGrid', () => {
  it('clears smoke only where the motion is', () => {
    // 4×2 mask: motion in the left half only
    const mask = maskFrom(['##..', '##..'])
    const grid = new Float32Array([1, 1, 1, 1]) // 2×2 grid
    const result = applyMotionToGrid(grid, 2, 2, mask, 4, 2, 0.5)
    expect(Array.from(result)).toEqual([0.5, 1, 0.5, 1])
    expect(Array.from(grid)).toEqual([1, 1, 1, 1]) // input untouched
  })

  it('scales by the share of moving pixels and never goes below zero', () => {
    const mask = maskFrom(['#...', '....']) // 1 of 8 pixels in the single cell
    expect(applyMotionToGrid(new Float32Array([1]), 1, 1, mask, 4, 2, 0.8)[0]).toBeCloseTo(0.9)
    expect(applyMotionToGrid(new Float32Array([0.1]), 1, 1, maskFrom(['####']), 4, 1, 1)[0]).toBe(0)
  })
})

describe('camera support and errors', () => {
  it('needs getUserMedia and a secure context', () => {
    const navigator = { mediaDevices: { getUserMedia() {} } }
    expect(isCameraSupported({ navigator, isSecureContext: true })).toBe(true)
    expect(isCameraSupported({ navigator, isSecureContext: false })).toBe(false)
    expect(isCameraSupported({ navigator: {}, isSecureContext: true })).toBe(false) // e.g. in-app browsers
  })

  it('explains each getUserMedia error', () => {
    expect(describeMediaError({ name: 'NotAllowedError' }).kind).toBe('denied')
    expect(describeMediaError({ name: 'PermissionDeniedError' }).kind).toBe('denied')
    expect(describeMediaError({ name: 'NotFoundError' }).kind).toBe('missing')
    expect(describeMediaError({ name: 'NotReadableError' }).message).toMatch(/another app/)
    expect(describeMediaError(null).kind).toBe('unsupported')
    expect(describeMediaError({ name: 'WeirdError' }).kind).toBe('error')
  })

  it('always offers the mouse/keyboard way out', () => {
    for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError', 'SecurityError', 'Other']) {
      expect(describeMediaError({ name }).message).toMatch(/mouse, finger or keyboard/)
    }
  })
})
