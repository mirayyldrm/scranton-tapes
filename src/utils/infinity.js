/**
 * Helpers for "Dunder Mifflin Infinity" mode: the old-school visitor counter and the
 * scrolling news ticker. Pure functions; numbers in the ticker come from cached API data.
 */
import { buildArchiveFacts } from './facts'

/** Stored visit counts must be non-negative integers; anything else restarts at 0. */
export function parseCount(value) {
  return Number.isInteger(value) && value >= 0 ? value : 0
}

/**
 * Digits for a hit counter, padded with zeros like the odometers on early-2000s websites.
 * Counts that outgrow the padding keep all their digits.
 * @returns {string[]} e.g. formatCounter(42, 6) → ['0','0','0','0','4','2']
 */
export function formatCounter(count, digits = 6) {
  return String(parseCount(count)).padStart(digits, '0').split('')
}

/** Fixed in-universe lines that open and close the ticker (configuration, not content). */
export const TICKER_OPENING = 'Welcome to Dunder Mifflin Infinity, the paper company of the future!'
export const TICKER_CLOSING = 'Questions? WUPHF the webmaster, Ryan Howard, VP of New Media.'

/**
 * Ticker announcements: the opening line, every archive fact that has data in the cache
 * (the same real numbers as the "FACT:" loading lines, without the prefix), the closing line.
 * @param {Parameters<typeof buildArchiveFacts>[0]} cached
 */
export function buildAnnouncements(cached) {
  const news = buildArchiveFacts(cached).map((fact) => fact.replace(/^FACT:\s*/, ''))
  return [TICKER_OPENING, ...news, TICKER_CLOSING]
}
