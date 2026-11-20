/**
 * Hand-written motion detection for Dwight's Fire Drill (no libraries).
 *
 * Every camera frame goes through the same small pipeline at 160×120 pixels:
 *   1. toGrayscale   RGBA → one brightness byte per pixel
 *   2. mirrorX       flip left/right, so moving your right hand clears smoke on the right
 *   3. frameDiff     |current − previous| per pixel: only what changed between frames is bright
 *   4. threshold     bright enough = motion (1), otherwise still (0)
 *   5. erode/dilate  "opening": erosion deletes lonely noise pixels, dilation regrows real blobs
 *   6. applyMotionToGrid  every smoke cell loses density in proportion to the motion under it
 *
 * All functions are pure: they never change their inputs. To avoid allocating new arrays
 * 18 times a second, callers may pass an `out` buffer to write the result into.
 */

export const MOTION_WIDTH = 160
export const MOTION_HEIGHT = 120

/** Difference (0–255) a pixel must exceed to count as motion, per sensitivity setting. */
export const SENSITIVITY_THRESHOLDS = { low: 40, normal: 26, high: 16 }

/**
 * Brightness of each pixel with the integer Rec. 601 luma formula
 * (0.299 R + 0.587 G + 0.114 B, scaled by 256 so it needs no floating point).
 * @param {Uint8ClampedArray} rgba width × height × 4 bytes (from ImageData)
 */
export function toGrayscale(rgba, width, height, out = new Uint8ClampedArray(width * height)) {
  for (let pixel = 0, byte = 0; pixel < width * height; pixel += 1, byte += 4) {
    out[pixel] = (77 * rgba[byte] + 150 * rgba[byte + 1] + 29 * rgba[byte + 2]) >> 8
  }
  return out
}

/** Mirror image (left ↔ right), like looking into a mirror. */
export function mirrorX(gray, width, height, out = new Uint8ClampedArray(width * height)) {
  for (let y = 0; y < height; y += 1) {
    const row = y * width
    for (let x = 0; x < width; x += 1) out[row + x] = gray[row + width - 1 - x]
  }
  return out
}

/** Absolute per-pixel difference between two grayscale frames. */
export function frameDiff(previous, current, out = new Uint8ClampedArray(current.length)) {
  for (let index = 0; index < current.length; index += 1) out[index] = Math.abs(current[index] - previous[index])
  return out
}

/** 1 where the value is above `limit`, 0 elsewhere. */
export function threshold(values, limit, out = new Uint8Array(values.length)) {
  for (let index = 0; index < values.length; index += 1) out[index] = values[index] > limit ? 1 : 0
  return out
}

/**
 * 3×3 morphology shared by erode and dilate. A pixel looks at itself and its 8 neighbours;
 * pixels outside the image count as 0 (still).
 * `all`: erosion keeps a pixel only if the whole neighbourhood is 1.
 * otherwise: dilation sets a pixel if any neighbour is 1.
 */
function morph(mask, width, height, out, all) {
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let hits = 0
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy
        if (ny < 0 || ny >= height) continue
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx
          if (nx >= 0 && nx < width && mask[ny * width + nx]) hits += 1
        }
      }
      out[y * width + x] = all ? (hits === 9 ? 1 : 0) : hits > 0 ? 1 : 0
    }
  }
  return out
}

/** Erosion: shrinks motion blobs by one pixel and deletes isolated noise pixels. */
export function erode(mask, width, height, out = new Uint8Array(width * height)) {
  return morph(mask, width, height, out, true)
}

/** Dilation: grows motion blobs by one pixel. */
export function dilate(mask, width, height, out = new Uint8Array(width * height)) {
  return morph(mask, width, height, out, false)
}

/** Fraction (0–1) of mask pixels that show motion. */
export function motionRatio(mask) {
  let count = 0
  for (let index = 0; index < mask.length; index += 1) count += mask[index]
  return mask.length ? count / mask.length : 0
}

/**
 * Clears smoke where there is motion. The mask is scaled onto the smoke grid with
 * normalised coordinates (both cover the whole screen), so every grid cell looks at its
 * own rectangle of mask pixels. Density drops by `strength × (share of moving pixels)`.
 *
 * @param {Float32Array} grid smoke densities (0–1), gridWidth × gridHeight
 * @param {Uint8Array} mask motion mask, maskWidth × maskHeight
 */
export function applyMotionToGrid(grid, gridWidth, gridHeight, mask, maskWidth, maskHeight, strength, out = new Float32Array(grid.length)) {
  for (let gy = 0; gy < gridHeight; gy += 1) {
    const y0 = Math.floor((gy * maskHeight) / gridHeight)
    const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * maskHeight) / gridHeight))
    for (let gx = 0; gx < gridWidth; gx += 1) {
      const x0 = Math.floor((gx * maskWidth) / gridWidth)
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * maskWidth) / gridWidth))
      let moving = 0
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) moving += mask[y * maskWidth + x]
      }
      const share = moving / ((y1 - y0) * (x1 - x0))
      const cell = gy * gridWidth + gx
      out[cell] = Math.max(0, grid[cell] - strength * share)
    }
  }
  return out
}
