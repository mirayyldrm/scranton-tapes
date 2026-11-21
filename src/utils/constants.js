/**
 * App-wide configuration constants.
 * These are fixed settings (IDs, labels, thresholds), not content:
 * every episode, person and rating shown on the site comes from the APIs.
 */

export const SITE_NAME = 'The Scranton Tapes'

/** TVMaze show id of The Office (US). */
export const SHOW_ID = 526

export const TVMAZE_BASE_URL = 'https://api.tvmaze.com'
export const OFFICE_API_BASE_URL = 'https://officeapi.akashrajpurohit.com'

/** Last season with Michael Scott as regional manager ("Michael Era"). */
export const MICHAEL_LAST_SEASON = 7

/** Number of seasons covered by The Office API's /season/:n endpoint. */
export const OFFICE_SEASON_COUNT = 9

/** Cards revealed per "Load more" click on listing pages. */
export const PAGE_SIZE = 24

/** A non-main-cast person needs at least this many episodes to count as "recurring". */
export const RECURRING_MIN_EPISODES = 3

/** Writers/directors need at least this many episodes to enter a leaderboard. */
export const LEADERBOARD_MIN_EPISODES = 3

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** Cache lifetimes. The show has ended, so Office API season data can live long. */
export const CACHE_TTL = {
  tvmaze: HOUR,
  officeSeason: 7 * DAY,
  officeQuote: DAY,
}

/**
 * Network behaviour per API.
 * The Office API sits behind a Cloudflare rate limit. Measured on 2026-11-20: requests 1.0 s
 * apart got HTTP 429 on the 8th call, 1.5 s apart on the 9th, 6 s apart never. That points to
 * roughly 6–7 requests per 10 s window, so we stay well below it (~4 per 10 s) and back off
 * for longer than Cloudflare's 10 s block when a 429 still happens.
 */
export const REQUEST_SETTINGS = {
  tvmaze: { concurrency: 4, minInterval: 0, timeout: 10_000, retries: 2 },
  office: { concurrency: 1, minInterval: 2_200, timeout: 10_000, retries: 2, backoffBase: 5_000 },
}

/** Eras used by the episode filter. */
export const ERAS = {
  michael: { label: 'Michael Era', description: `Seasons 1–${MICHAEL_LAST_SEASON}` },
  after: { label: 'After Michael', description: `Seasons ${MICHAEL_LAST_SEASON + 1}–9` },
}

/** Collections are derived by searching episode titles and summaries for a pattern. */
export const COLLECTIONS = {
  halloween: { label: 'Halloween', emoji: '🎃', pattern: /hallowe(?:e)?n|costume contest|trick[- ]or[- ]treat/i },
  christmas: { label: 'Christmas', emoji: '🎄', pattern: /christmas|secret santa|holiday party/i },
}

/**
 * Rooms on the Home page floor plan. Each room is a door to a section of the site;
 * the optional `filmedHere` episode is resolved to a real TVMaze episode at runtime and
 * `extraLink` adds a second small door (e.g. the Warehouse leads to Casino Night).
 * `area` is a CSS grid-area name used by the blueprint layout.
 */
export const ROOMS = [
  { id: 'reception', name: 'Reception', to: '/visitors', section: 'Visitors Log', area: 'reception', filmedHere: { season: 1, number: 1 } },
  { id: 'michael', name: "Michael's Office", to: '/dundies', section: 'The Dundies', area: 'michael', filmedHere: { season: 7, number: 22 } },
  { id: 'conference', name: 'Conference Room', to: '/report', section: 'Quarterly Report', area: 'conference', filmedHere: { season: 1, number: 2 } },
  { id: 'break', name: 'Break Room', to: '/olympics', section: 'Office Olympics', area: 'break', filmedHere: { season: 2, number: 3 } },
  { id: 'annex', name: 'Annex', to: '/employees', section: 'Employees', area: 'annex', filmedHere: { season: 4, number: 18 } },
  {
    id: 'warehouse',
    name: 'Warehouse',
    to: '/episodes',
    section: 'Footage Archive',
    area: 'warehouse',
    filmedHere: { season: 2, number: 22 },
    extraLink: { to: '/casino', label: 'Spin the Casino Night reels', emoji: '🎰' },
  },
  { id: 'records', name: 'Records Room', to: '/seasons', section: 'Fiscal Years', area: 'records', filmedHere: null },
]

/** The bullpen is not a door to a page; it holds the fire alarm ("Stress Relief" fire drill). */
export const BULLPEN = { filmedHere: { season: 5, number: 14 } }

/** Main navigation, shared by the Navbar and the mobile menu. */
export const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/episodes', label: 'Footage' },
  { to: '/employees', label: 'Employees' },
  { to: '/visitors', label: 'Visitors' },
  { to: '/seasons', label: 'Fiscal Years' },
  { to: '/dundies', label: 'Dundies' },
  { to: '/report', label: 'Report' },
  { to: '/olympics', label: 'Olympics' },
  { to: '/casino', label: 'Casino' },
]

/** localStorage keys for user preferences (separate from the API cache). */
export const STORAGE_KEYS = {
  theme: 'scranton:pref:theme',
  /** Boolean Halloween switch from before the theme system; migrated once, then removed. */
  legacyHalloween: 'scranton:pref:halloween',
  visits: 'scranton:pref:visits',
  watched: 'scranton:pref:watched',
  fireDrillBest: 'scranton:pref:fire-drill-best',
  secrets: 'scranton:pref:secrets',
  olympicsScores: 'scranton:pref:olympics-scores',
}
