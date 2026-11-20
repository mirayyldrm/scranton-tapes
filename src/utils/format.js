/** Small, pure formatting helpers used across pages. */

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const numberFormatter = new Intl.NumberFormat('en-US')

/** "2005-03-24" -> "Mar 24, 2005". Returns "Unknown date" for missing values. */
export function formatDate(isoDate) {
  if (!isoDate) return 'Unknown date'
  const date = new Date(`${isoDate.slice(0, 10)}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? 'Unknown date' : dateFormatter.format(date)
}

/** Year part of an ISO date, or null. */
export function yearOf(isoDate) {
  return isoDate ? Number(isoDate.slice(0, 4)) || null : null
}

/** (2, 5) -> "S02E05" */
export function episodeCode(season, number) {
  const pad = (value) => String(value ?? '?').padStart(2, '0')
  return `S${pad(season)}E${pad(number)}`
}

/** 30 -> "30 min" */
export function formatRuntime(minutes) {
  return minutes ? `${minutes} min` : 'Runtime unknown'
}

/** 8.456 -> "8.5"; null -> "–" */
export function formatRating(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : '–'
}

/** 15245 -> "15,245" */
export function formatNumber(value) {
  return typeof value === 'number' ? numberFormatter.format(value) : '–'
}

/**
 * Converts elapsed frames to a camcorder timecode "HH:MM:SS:FF".
 * @param {number} totalFrames
 * @param {number} [fps]
 */
export function formatTimecode(totalFrames, fps = 24) {
  const frames = Math.max(0, Math.floor(totalFrames))
  const ff = frames % fps
  const totalSeconds = Math.floor(frames / fps)
  const ss = totalSeconds % 60
  const mm = Math.floor(totalSeconds / 60) % 60
  const hh = Math.floor(totalSeconds / 3600) % 100
  return [hh, mm, ss, ff].map((part) => String(part).padStart(2, '0')).join(':')
}

/** Plural helper: (1, 'episode') -> "1 episode", (3, 'episode') -> "3 episodes" */
export function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`
}

/** "Pam Beesly" -> "PB" (used when a person has no photo). */
export function initialsOf(name) {
  return String(name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
}
