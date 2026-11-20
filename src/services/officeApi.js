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
import { fetchJson } from './http'
import { createRequestQueue } from './requestQueue'

const settings = REQUEST_SETTINGS.office
const queue = createRequestQueue(settings)

function officeFetch(path, signal, init) {
  return queue(
    () =>
      fetchJson(`${OFFICE_API_BASE_URL}${path}`, {
        signal,
        init,
        timeout: settings.timeout,
        retries: settings.retries,
        backoffBase: settings.backoffBase,
        // Cloudflare's 429 page has no CORS header, so the browser reports it as a network error.
        retryOnNetworkError: true,
      }),
    signal,
  )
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

/** A random quote. Bypasses the HTTP cache (the API sends max-age=60) so "New take" really changes. */
export function getRandomQuote({ signal } = {}) {
  return officeFetch('/quote/random', signal, { cache: 'no-store' }).then(toQuote)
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
