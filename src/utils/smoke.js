/**
 * Smoke for Dwight's Fire Drill: a grid of densities (0 = clear air, 1 = thick smoke).
 * Pure functions; the grid is a Float32Array of cols × rows cells, row by row.
 */

/** The drill is complete once this share of the smoke (in %) is gone. */
export const DRILL_GOAL = 90

/** A grid full of smoke. */
export function createSmokeGrid(cols, rows, density = 1) {
  return new Float32Array(cols * rows).fill(density)
}

/** Total amount of smoke in the grid. */
export function smokeTotal(grid) {
  let total = 0
  for (let index = 0; index < grid.length; index += 1) total += grid[index]
  return total
}

/** Share of the starting smoke that has been cleared, 0–100. */
export function clearedPercent(grid, initialTotal) {
  if (!(initialTotal > 0)) return 100
  return Math.min(100, Math.max(0, (1 - smokeTotal(grid) / initialTotal) * 100))
}

/**
 * Lets smoke drift into its neighbours (4-neighbour diffusion). Smoke flows from thick to
 * thin cells, so cleared areas slowly fill back in, but the total never changes: what one
 * cell gives, its neighbour receives (edges act as walls). `rate` must be between 0 and 1.
 */
export function diffuseSmoke(grid, cols, rows, rate, out = new Float32Array(grid.length)) {
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const index = y * cols + x
      const here = grid[index]
      const left = x > 0 ? grid[index - 1] : here
      const right = x < cols - 1 ? grid[index + 1] : here
      const up = y > 0 ? grid[index - cols] : here
      const down = y < rows - 1 ? grid[index + cols] : here
      out[index] = here + rate * ((left + right + up + down) / 4 - here)
    }
  }
  return out
}

/**
 * Clears a soft round patch around (cx, cy), measured in grid cells. The middle clears by
 * `strength`, the edge of the circle by almost nothing.
 */
export function clearCircle(grid, cols, rows, cx, cy, radius, strength, out = Float32Array.from(grid)) {
  if (out !== grid) out.set(grid)
  const x0 = Math.max(0, Math.floor(cx - radius))
  const x1 = Math.min(cols - 1, Math.ceil(cx + radius))
  const y0 = Math.max(0, Math.floor(cy - radius))
  const y1 = Math.min(rows - 1, Math.ceil(cy + radius))
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      const distance = Math.hypot(x + 0.5 - cx, y + 0.5 - cy)
      if (distance >= radius) continue
      const index = y * cols + x
      out[index] = Math.max(0, out[index] - strength * (1 - distance / radius))
    }
  }
  return out
}

/**
 * Clears along a drag from one point to the next. Fast drags would otherwise leave gaps,
 * so circles are stamped every half radius along the line (like a brush stroke).
 */
export function clearAlong(grid, cols, rows, from, to, radius, strength) {
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / (radius / 2)))
  let result = Float32Array.from(grid)
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps
    result = clearCircle(result, cols, rows, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, radius, strength, result)
  }
  return result
}

/** Deterministic pseudo-random value for a lattice point, in [0, 1). */
function hash(ix, iy) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/**
 * Smooth "value noise": random values on a lattice, blended with a smoothstep curve.
 * Sliding the coordinates over time makes the smoke billow. Same input, same output, [0, 1).
 */
export function valueNoise(x, y) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * sx
  const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * sx
  return top + (bottom - top) * sy
}

/** Stored best times → `{ camera, pointer }` in milliseconds (null = no record yet). */
export function parseBestTimes(value) {
  const valid = (time) => (Number.isFinite(time) && time > 0 ? time : null)
  return { camera: valid(value?.camera), pointer: valid(value?.pointer) }
}

/**
 * Records a finished drill. Camera and mouse/keyboard runs keep separate records.
 * @returns {{ best: { camera: number|null, pointer: number|null }, isRecord: boolean }}
 */
export function updateBest(best, mode, ms) {
  const previous = best[mode]
  const isRecord = previous == null || ms < previous
  return { best: isRecord ? { ...best, [mode]: ms } : best, isRecord }
}

/** 42 300 ms → "0:42.3" */
export function formatDrillTime(ms) {
  const tenths = Math.floor(Math.max(0, ms) / 100)
  const minutes = Math.floor(tenths / 600)
  const seconds = Math.floor((tenths % 600) / 10)
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths % 10}`
}
