/**
 * Voice commands: turns what the browser's speech recognition heard into an action.
 * Pure functions; hooks/useSpeechCommand.js does the listening.
 *
 * Recognition is fuzzy, so near misses are accepted: "park or" and "par core" both mean
 * "parkour", "season tree" means "season three". The navigation commands come from the
 * same configuration as the floor plan and the navbar (ROOMS, NAV_LINKS), so a new page
 * automatically gets a voice command.
 */
import { NAV_LINKS, ROOMS } from './constants'

/** True when this browser has speech recognition (Chrome, Edge, Safari; not Firefox). */
export function isSpeechSupported(env = globalThis) {
  return Boolean(env.SpeechRecognition || env.webkitSpeechRecognition)
}

/** Lower case, no punctuation or accents, "&" → "and", single spaces. */
export function normalizeSpeech(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * "parkour" as speech engines tend to hear it. A plain "park" is not enough,
 * so "the park" or "parking" never trigger it.
 */
const PARKOUR_PATTERN = /\b(?:par\s?kou?re?|park\s?(?:or|our|ore|core|cour|kour|er)|par\s?core|parker|parcour|parkor)\b/

/** Spoken season numbers, including common mishearings ("tree", "for", "ate"). */
const NUMBER_WORDS = {
  one: 1, won: 1, first: 1,
  two: 2, to: 2, too: 2, second: 2,
  three: 3, tree: 3, free: 3, third: 3,
  four: 4, for: 4, fore: 4, fourth: 4,
  five: 5, fifth: 5,
  six: 6, sixth: 6,
  seven: 7, seventh: 7,
  eight: 8, ate: 8, eighth: 8,
  nine: 9, nein: 9, ninth: 9,
}
const SEASON_PATTERN = /\bseason (\w+)\b/

/** Extra spoken names for pages (fixed configuration), on top of the room and nav labels. */
const EXTRA_PHRASES = {
  '/dundies': ['dundies', 'dundie', 'dundee', 'dundees', 'awards'],
  '/casino': ['casino', 'casino night'],
  '/episodes': ['episodes', 'archive', 'tapes'],
  '/seasons': ['seasons'],
  '/visitors': ['visitors', 'visitor', 'guest book'],
  '/employees': ['employees', 'staff'],
  '/olympics': ['olympics'],
  '/report': ['report'],
  '/': ['home', 'lobby'],
}

const LABELS = Object.fromEntries(NAV_LINKS.map((link) => [link.to, link.label]))
const labelFor = (to) => ROOMS.find((room) => room.to === to)?.section ?? LABELS[to] ?? to

/**
 * Every spoken phrase → page, longest phrases first so "casino night" beats "casino" and
 * "michaels office" is not mistaken for something shorter.
 */
export const VOICE_COMMANDS = (() => {
  const entries = new Map()
  const add = (phrase, to) => {
    const key = normalizeSpeech(phrase)
    if (key && !entries.has(key)) entries.set(key, to)
  }
  for (const room of ROOMS) {
    add(room.name, room.to) // "Michael's Office" → "michaels office"
    add(room.section, room.to) // "Quarterly Report"
  }
  for (const link of NAV_LINKS) add(link.label, link.to)
  for (const [to, phrases] of Object.entries(EXTRA_PHRASES)) phrases.forEach((phrase) => add(phrase, to))
  return [...entries]
    .map(([phrase, to]) => ({ phrase, to, label: labelFor(to) }))
    .sort((a, b) => b.phrase.length - a.phrase.length)
})()

const containsPhrase = (text, phrase) => ` ${text} `.includes(` ${phrase} `)

/** Season number from "season three" / "season 3" / "season tree", or null. */
function seasonFrom(text) {
  const word = text.match(SEASON_PATTERN)?.[1]
  if (!word) return null
  const number = /^\d+$/.test(word) ? Number(word) : NUMBER_WORDS[word]
  return number >= 1 && number <= 9 ? number : null
}

/** Matches one transcript. */
function matchOne(transcript) {
  const text = normalizeSpeech(transcript)
  if (!text) return null
  if (PARKOUR_PATTERN.test(text)) return { type: 'parkour' }
  const season = seasonFrom(text)
  if (season) return { type: 'navigate', to: `/seasons/${season}`, label: `Season ${season}` }
  const command = VOICE_COMMANDS.find((entry) => containsPhrase(text, entry.phrase))
  return command ? { type: 'navigate', to: command.to, label: command.label } : null
}

/**
 * The first alternative (most confident first) that is a known command wins.
 * Safari and Android often give only one alternative; that works the same way.
 * @param {string[]} alternatives transcripts from the speech engine
 * @returns {{ type: 'parkour' } | { type: 'navigate', to: string, label: string } | { type: 'unknown', heard: string }}
 */
export function matchVoiceCommand(alternatives) {
  for (const transcript of alternatives) {
    const command = matchOne(transcript)
    if (command) return command
  }
  return { type: 'unknown', heard: (alternatives[0] ?? '').trim() }
}

/**
 * Transcripts from a SpeechRecognition result list (interim or final): the words recognised
 * so far, once with each alternative for the newest piece.
 * @param {ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>} results
 */
export function alternativesFrom(results) {
  const list = Array.from(results ?? [])
  if (list.length === 0) return []
  const before = list
    .slice(0, -1)
    .map((result) => result[0]?.transcript ?? '')
    .join(' ')
  return Array.from(list.at(-1), (alternative) => `${before} ${alternative.transcript}`.trim()).filter(Boolean)
}

/** Readable messages for SpeechRecognition error codes (they differ a bit per browser). */
export function describeSpeechError(code) {
  switch (code) {
    case 'not-allowed':
      return "Microphone access was blocked. Allow it in the browser's site settings (on a Mac also in System Settings › Privacy & Security › Microphone), or use the buttons."
    case 'service-not-allowed':
      return "The browser's speech service is switched off. On a Mac or iPhone, turn on Dictation (and Siri) in Settings, then try again."
    case 'no-speech':
      return "I didn't hear anything. Press the microphone and say a command."
    case 'audio-capture':
      return 'No microphone was found.'
    case 'network':
      return 'The speech service could not be reached. Check your internet connection.'
    case 'language-not-supported':
      return "This browser can't recognise English speech."
    case 'aborted':
      return 'Listening stopped.'
    default:
      return 'Speech recognition failed. Try again, or use the buttons.'
  }
}
