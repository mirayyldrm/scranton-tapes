/**
 * Matches TVMaze episodes with The Office API episodes.
 *
 * Episode numbers cannot be trusted: TVMaze splits 14 two-part episodes into "(1)" and "(2)"
 * while The Office API keeps them as one entry, so numbers drift apart inside a season.
 * Instead we compare normalized titles within the same season:
 *   "A Benihana Christmas (1)" -> { base: "benihana christmas", part: 1 }
 *   "The Manager and the Salesman" -> { base: "manager salesman", part: null }
 */

const STOPWORDS = new Set(['the', 'a', 'an', 'and'])
const PART_WORDS = { one: 1, two: 2, three: 3 }

/** Matches "(1)", "(Part 2)", ": Part 1", "Part Two". */
const PART_PATTERN = /\(\s*(?:part\s*)?(\d+)\s*\)|\bpart\s*(\d+|one|two|three)\b/

/**
 * Splits a title into a comparable base and an optional part number.
 * @param {string} title
 * @returns {{ base: string, part: number|null }}
 */
export function parseTitle(title) {
  let text = String(title ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // remove accents
    .toLowerCase()

  let part = null
  const partMatch = PART_PATTERN.exec(text)
  if (partMatch) {
    const raw = partMatch[1] ?? partMatch[2]
    part = PART_WORDS[raw] ?? Number(raw)
    text = text.slice(0, partMatch.index) + ' ' + text.slice(partMatch.index + partMatch[0].length)
  }

  const base = text
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((word) => word && !STOPWORDS.has(word))
    .join(' ')

  return { base, part }
}

/** Normalized title as a single string, e.g. "benihana christmas#1". */
export function normalizeTitle(title) {
  const { base, part } = parseTitle(title)
  return part === null ? base : `${base}#${part}`
}

/**
 * Matches one season of TVMaze episodes with the same season from The Office API.
 * 1. exact match on base + part
 * 2. otherwise, if exactly one Office entry has the same base, use it. This links both
 *    TVMaze halves of a two-parter to the single combined Office entry (`combined: true`).
 *
 * @param {Array<{ id: number, name: string }>} tvEpisodes
 * @param {Array<{ title: string }>} officeEpisodes
 * @returns {{ matches: Map<number, { office: object, combined: boolean }>, unmatchedTv: object[], unmatchedOffice: object[] }}
 */
export function matchSeasonEpisodes(tvEpisodes, officeEpisodes) {
  const byKey = new Map()
  const byBase = new Map()
  for (const office of officeEpisodes) {
    const parsed = parseTitle(office.title)
    byKey.set(`${parsed.base}#${parsed.part}`, { office, parsed })
    if (!byBase.has(parsed.base)) byBase.set(parsed.base, [])
    byBase.get(parsed.base).push({ office, parsed })
  }

  const matches = new Map()
  const used = new Set()
  const unmatchedTv = []

  for (const episode of tvEpisodes) {
    const parsed = parseTitle(episode.name)
    const exact = byKey.get(`${parsed.base}#${parsed.part}`)
    const sameBase = byBase.get(parsed.base) ?? []
    const candidate = exact ?? (sameBase.length === 1 ? sameBase[0] : null)

    if (!candidate) {
      unmatchedTv.push(episode)
      continue
    }
    matches.set(episode.id, {
      office: candidate.office,
      combined: parsed.part !== null && candidate.parsed.part === null,
    })
    used.add(candidate.office)
  }

  return { matches, unmatchedTv, unmatchedOffice: officeEpisodes.filter((office) => !used.has(office)) }
}

/** Development-only console report of episodes that could not be matched. */
function reportUnmatched(season, { unmatchedTv, unmatchedOffice }) {
  if (!import.meta.env?.DEV || (unmatchedTv.length === 0 && unmatchedOffice.length === 0)) return
  console.warn(`[matching] Season ${season}: unmatched episodes`, {
    tvmaze: unmatchedTv.map((episode) => episode.name),
    officeApi: unmatchedOffice.map((office) => office.title),
  })
}

/**
 * Adds Office API data to TVMaze episodes. Seasons whose Office data is missing
 * (still loading or failed) keep `office: null`, so the UI can hide those fields.
 *
 * Each attached `office` object gets a `key` ("S3-10": Office season + episode number)
 * that identifies the Office entry; statistics use it to count a combined two-parter once.
 *
 * @param {object[]} episodes TVMaze episodes
 * @param {Record<number, object[]>} officeBySeason Office API episodes per season number
 */
export function mergeOfficeData(episodes, officeBySeason) {
  const officeByEpisodeId = new Map()
  const seasons = [...new Set(episodes.map((episode) => episode.season))]

  for (const season of seasons) {
    const officeEpisodes = officeBySeason[season]
    if (!officeEpisodes) continue
    const result = matchSeasonEpisodes(
      episodes.filter((episode) => episode.season === season),
      officeEpisodes,
    )
    reportUnmatched(season, result)
    for (const [episodeId, { office, combined }] of result.matches) {
      officeByEpisodeId.set(episodeId, { ...office, key: `S${office.season}-${office.episode}`, combined })
    }
  }

  return episodes.map((episode) => ({ ...episode, office: officeByEpisodeId.get(episode.id) ?? null }))
}
