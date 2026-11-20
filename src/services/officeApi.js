/**
 * The Office API client (https://officeapi.akashrajpurohit.com).
 * Provides quotes with character avatars and per-episode IMDb ratings, votes,
 * directors and writers.
 *
 * The API sits behind a strict Cloudflare rate limit (~6 quick requests trigger HTTP 429),
 * so every request goes through a one-at-a-time queue with a minimum gap, and season data
 * (which never changes: the show has ended) is kept in localStorage for 7 days.
 * Callers must treat this API as optional: if it fails, the site keeps working without it.
 */
import { CACHE_TTL, OFFICE_API_BASE_URL, REQUEST_SETTINGS } from '../utils/constants'
import { cachedRequest, peekCache } from './cache'
import { ApiError, fetchJson } from './http'
import { createRequestQueue } from './requestQueue'

const settings = REQUEST_SETTINGS.office
const queue = createRequestQueue(settings)

/**
 * Circuit breaker: once the API has failed to answer (after all retries), requests made in
 * the next minute fail immediately instead of each waiting through its own retries.
 * This lets pages hide Office-only fields quickly when the API is down.
 */
const OUTAGE_COOLDOWN = 60_000
let outageUntil = 0

function isOutageError(error) {
  return error instanceof ApiError && (error.kind === 'network' || error.kind === 'timeout' || error.status >= 500)
}

/** Lets the next request try the network again (used by "Try again" buttons). */
export function resetOfficeOutage() {
  outageUntil = 0
}

function officeFetch(path, signal, init) {
  return queue(async () => {
    if (Date.now() < outageUntil) {
      throw new ApiError('The Office API is not answering right now.', { kind: 'network' })
    }
    try {
      return await fetchJson(`${OFFICE_API_BASE_URL}${path}`, {
        signal,
        init,
        timeout: settings.timeout,
        retries: settings.retries,
        backoffBase: settings.backoffBase,
        // Cloudflare's 429 page has no CORS header, so the browser reports it as a network error.
        retryOnNetworkError: true,
      })
    } catch (error) {
      if (isOutageError(error)) outageUntil = Date.now() + OUTAGE_COOLDOWN
      throw error
    }
  }, signal)
}

/* ---------- Mappers ---------- */

function toQuote(raw) {
  return {
    id: raw.id,
    character: raw.character,
    quote: raw.quote,
    avatarUrl: raw.character_avatar_url || null,
  }
}

/** Keeps only the fields we use (the long description is dropped to save storage). */
function toOfficeEpisode(raw) {
  return {
    season: raw.season,
    episode: raw.episode,
    title: raw.title,
    airDate: raw.airDate ?? null,
    imdbRating: typeof raw.imdbRating === 'number' ? raw.imdbRating : null,
    totalVotes: typeof raw.totalVotes === 'number' ? raw.totalVotes : null,
    directedBy: raw.directedBy ?? '',
    writtenBy: raw.writtenBy ?? '',
  }
}

/* ---------- Public API ---------- */

/**
 * A random quote. `draw` numbers the request ("take 1", "take 2"…): each draw is cached in
 * memory for this page load only, so StrictMode's double effect or a remount reuses the same
 * quote instead of spending another rate-limited request, while a new draw gets a new quote.
 * The fetch bypasses the HTTP cache (the API sends max-age=60), otherwise every draw would repeat.
 */
export function getRandomQuote({ signal, draw = 1 } = {}) {
  return cachedRequest(
    `office:/quote/random#${draw}`,
    (shared) => officeFetch('/quote/random', shared, { cache: 'no-store' }).then(toQuote),
    { ttl: CACHE_TTL.officeQuote, storage: 'memory', signal },
  )
}

export function getQuote(id, { signal } = {}) {
  return cachedRequest(`office:/quote/${id}`, (shared) => officeFetch(`/quote/${id}`, shared).then(toQuote), {
    ttl: CACHE_TTL.officeQuote,
    storage: 'session',
    signal,
  })
}

const seasonKey = (seasonNumber) => `office:/season/${seasonNumber}`

/** IMDb ratings, votes, directors and writers for every episode of one season. */
export function getSeasonDetails(seasonNumber, { signal } = {}) {
  return cachedRequest(
    seasonKey(seasonNumber),
    (shared) => officeFetch(`/season/${seasonNumber}`, shared).then((list) => list.map(toOfficeEpisode)),
    { ttl: CACHE_TTL.officeSeason, storage: 'local', signal },
  )
}

/** Synchronous look-up of an already cached season (no request). */
export function peekSeasonDetails(seasonNumber) {
  return peekCache(seasonKey(seasonNumber), 'local')
}
