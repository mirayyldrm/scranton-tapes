/**
 * TVMaze API client (https://www.tvmaze.com/api). No API key required.
 * Responses are reduced to the fields the app uses ("mappers") before caching,
 * which keeps sessionStorage small and gives the UI a stable data shape.
 * TVMaze data is licensed CC BY-SA; attribution lives in the Footer.
 */
import { CACHE_TTL, REQUEST_SETTINGS, SHOW_ID, TVMAZE_BASE_URL } from '../utils/constants'
import { htmlToText } from '../utils/html'
import { cachedRequest, peekCache } from './cache'
import { fetchJson } from './http'
import { createRequestQueue } from './requestQueue'

const settings = REQUEST_SETTINGS.tvmaze
const queue = createRequestQueue(settings)

/**
 * Cached, rate-limited GET for a TVMaze path.
 * @param {string} path e.g. "/shows/526/episodes"
 * @param {(raw: any) => any} transform maps the raw JSON to the app's data shape
 * @param {{ signal?: AbortSignal }} [options]
 */
function request(path, transform, { signal } = {}) {
  return cachedRequest(
    `tvmaze:${path}`,
    (sharedSignal) =>
      queue(
        () =>
          fetchJson(`${TVMAZE_BASE_URL}${path}`, {
            signal: sharedSignal,
            timeout: settings.timeout,
            retries: settings.retries,
          }),
        sharedSignal,
      ).then(transform),
    { ttl: CACHE_TTL.tvmaze, storage: 'session', signal },
  )
}

/* ---------- Mappers: raw TVMaze JSON -> app models ---------- */

function toImage(image) {
  return image ? { medium: image.medium, original: image.original } : null
}

/** Extracts the numeric id at the end of a TVMaze API link. */
function idFromHref(href) {
  const match = /\/(\d+)$/.exec(href ?? '')
  return match ? Number(match[1]) : null
}

export function toEpisode(raw) {
  return {
    id: raw.id,
    name: raw.name,
    season: raw.season,
    number: raw.number,
    airdate: raw.airdate || null,
    runtime: raw.runtime ?? null,
    rating: raw.rating?.average ?? null,
    image: toImage(raw.image),
    summary: htmlToText(raw.summary),
    url: raw.url,
    showId: idFromHref(raw._links?.show?.href) ?? SHOW_ID,
  }
}

function toPersonSummary(raw) {
  return { id: raw.id, name: raw.name, image: toImage(raw.image) }
}

function toPerson(raw) {
  return {
    ...toPersonSummary(raw),
    birthday: raw.birthday ?? null,
    deathday: raw.deathday ?? null,
    gender: raw.gender ?? null,
    country: raw.country?.name ?? null,
    url: raw.url,
  }
}

/** One cast or guest-cast entry: who played which character. */
function toCredit(raw) {
  return {
    person: toPersonSummary(raw.person),
    character: { id: raw.character.id, name: raw.character.name, image: toImage(raw.character.image) },
    self: Boolean(raw.self),
    voice: Boolean(raw.voice),
  }
}

function toShowSummary(raw) {
  return {
    id: raw.id,
    name: raw.name,
    premiered: raw.premiered ?? null,
    ended: raw.ended ?? null,
    network: raw.network?.name ?? raw.webChannel?.name ?? null,
    image: toImage(raw.image),
    url: raw.url,
  }
}

function toShow(raw) {
  return {
    ...toShowSummary(raw),
    status: raw.status,
    rating: raw.rating?.average ?? null,
    genres: raw.genres ?? [],
    runtime: raw.runtime ?? raw.averageRuntime ?? null,
    summary: htmlToText(raw.summary),
    officialSite: raw.officialSite ?? null,
  }
}

function toSeason(raw) {
  return {
    id: raw.id,
    number: raw.number,
    episodeOrder: raw.episodeOrder ?? null,
    premiereDate: raw.premiereDate ?? null,
    endDate: raw.endDate ?? null,
    image: toImage(raw.image),
    summary: htmlToText(raw.summary),
  }
}

/** Regular episodes only: the season endpoint also returns specials with number === null. */
function isRegularEpisode(raw) {
  return raw.number !== null && raw.type !== 'insignificant_special'
}

/* ---------- Public API ---------- */

export const getShow = (options) => request(`/shows/${SHOW_ID}`, toShow, options)

export const getEpisodes = (options) =>
  request(`/shows/${SHOW_ID}/episodes`, (list) => list.filter(isRegularEpisode).map(toEpisode), options)

export const getSeasons = (options) => request(`/shows/${SHOW_ID}/seasons`, (list) => list.map(toSeason), options)

export const getCast = (options) => request(`/shows/${SHOW_ID}/cast`, (list) => list.map(toCredit), options)

/** Episodes of one season, each with its guest cast. Used to build the guest index. */
export const getSeasonGuestCast = (seasonId, options) =>
  request(
    `/seasons/${seasonId}/episodes?embed=guestcast`,
    (list) =>
      list.filter(isRegularEpisode).map((raw) => {
        const { id, name, season, number, airdate } = toEpisode(raw)
        return { episode: { id, name, season, number, airdate }, guests: (raw._embedded?.guestcast ?? []).map(toCredit) }
      }),
    options,
  )

export const getEpisode = (id, options) => request(`/episodes/${id}`, toEpisode, options)

export const getEpisodeGuestCast = (id, options) =>
  request(`/episodes/${id}/guestcast`, (list) => list.map(toCredit), options)

export const getPerson = (id, options) => request(`/people/${id}`, toPerson, options)

/** Other shows a person appeared in (cast credits with the show embedded). */
export const getPersonCredits = (id, options) =>
  request(
    `/people/${id}/castcredits?embed=show`,
    (list) => list.filter((credit) => credit._embedded?.show).map((credit) => toShowSummary(credit._embedded.show)),
    options,
  )

/**
 * Show-wide lists that are already cached, read synchronously without any request.
 * Missing entries are undefined. Used for "FACT:" messages with real numbers.
 */
export function peekShowData() {
  return {
    episodes: peekCache(`tvmaze:/shows/${SHOW_ID}/episodes`),
    cast: peekCache(`tvmaze:/shows/${SHOW_ID}/cast`),
    seasons: peekCache(`tvmaze:/shows/${SHOW_ID}/seasons`),
  }
}
