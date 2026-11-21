import { describe, expect, it } from 'vitest'
import { alternativesFrom, describeSpeechError, isSpeechSupported, matchVoiceCommand, normalizeSpeech, VOICE_COMMANDS } from '../utils/voice'

const go = (to) => expect.objectContaining({ type: 'navigate', to })

describe('normalizeSpeech', () => {
  it('lower-cases and removes punctuation and apostrophes', () => {
    expect(normalizeSpeech("Michael's Office!")).toBe('michaels office')
    expect(normalizeSpeech('  PARKOUR!!  ')).toBe('parkour')
  })
})

describe('parkour', () => {
  it('accepts the word and the usual mishearings', () => {
    for (const heard of ['parkour', 'Parkour!', 'park or', 'par core', 'park our', 'parker', 'par kour', 'parcour', 'do parkour now']) {
      expect(matchVoiceCommand([heard])).toEqual({ type: 'parkour' })
    }
  })

  it('does not fire for a plain "park" or similar words', () => {
    for (const heard of ['park', 'the park', 'parking lot', 'parkway', 'part four']) {
      expect(matchVoiceCommand([heard]).type).not.toBe('parkour')
    }
  })

  it('wins over a page name in the same sentence', () => {
    expect(matchVoiceCommand(['parkour to the dundies'])).toEqual({ type: 'parkour' })
  })
})

describe('navigation commands', () => {
  it('knows page names, room names and spoken variants', () => {
    expect(matchVoiceCommand(['Dundies'])).toEqual(go('/dundies'))
    expect(matchVoiceCommand(['dundee'])).toEqual(go('/dundies'))
    expect(matchVoiceCommand(['report'])).toEqual(go('/report'))
    expect(matchVoiceCommand(['Casino'])).toEqual(go('/casino'))
    expect(matchVoiceCommand(['visitors'])).toEqual(go('/visitors'))
    expect(matchVoiceCommand(["Michael's office"])).toEqual(go('/dundies'))
    expect(matchVoiceCommand(['take me to the break room'])).toEqual(go('/olympics'))
    expect(matchVoiceCommand(['records room'])).toEqual(go('/seasons'))
  })

  it('opens a season by number, digit or mishearing', () => {
    expect(matchVoiceCommand(['season three'])).toEqual({ type: 'navigate', to: '/seasons/3', label: 'Season 3' })
    expect(matchVoiceCommand(['Season 3'])).toEqual(go('/seasons/3'))
    expect(matchVoiceCommand(['season tree'])).toEqual(go('/seasons/3'))
    expect(matchVoiceCommand(['season nine'])).toEqual(go('/seasons/9'))
    expect(matchVoiceCommand(['season twelve']).type).toBe('unknown')
  })

  it('builds commands from the site configuration', () => {
    const phrases = VOICE_COMMANDS.map((command) => command.phrase)
    expect(phrases).toEqual(expect.arrayContaining(['michaels office', 'quarterly report', 'casino', 'fiscal years']))
    // longest first, so "casino night" is tried before "casino"
    expect(phrases.indexOf('casino night')).toBeLessThan(phrases.indexOf('casino'))
  })
})

describe('alternatives', () => {
  it('takes the first alternative that is a command', () => {
    expect(matchVoiceCommand(['park', 'parkour'])).toEqual({ type: 'parkour' })
    expect(matchVoiceCommand(['the undies', 'the dundies'])).toEqual(go('/dundies'))
  })

  it('works with a single alternative (Safari, Android)', () => {
    expect(matchVoiceCommand(['casino night'])).toEqual(go('/casino'))
  })

  it('reports what was heard when nothing matches', () => {
    expect(matchVoiceCommand(['  bears beets battlestar  ', 'bears'])).toEqual({ type: 'unknown', heard: 'bears beets battlestar' })
    expect(matchVoiceCommand([])).toEqual({ type: 'unknown', heard: '' })
  })

  it('reads transcripts from interim and final speech results', () => {
    const result = (isFinal, ...texts) => Object.assign(texts.map((transcript) => ({ transcript })), { isFinal })
    expect(alternativesFrom([result(false, 'park', 'parkour')])).toEqual(['park', 'parkour'])
    expect(alternativesFrom([result(true, 'take me to'), result(false, 'the dundies', 'the undies')])).toEqual([
      'take me to the dundies',
      'take me to the undies',
    ])
    expect(alternativesFrom([])).toEqual([])
  })
})

describe('support and errors', () => {
  it('detects speech recognition, prefixed or not', () => {
    expect(isSpeechSupported({ webkitSpeechRecognition: function Recognition() {} })).toBe(true)
    expect(isSpeechSupported({ SpeechRecognition: function Recognition() {} })).toBe(true)
    expect(isSpeechSupported({})).toBe(false) // Firefox
  })

  it('explains each error code, including Safari without Dictation', () => {
    expect(describeSpeechError('not-allowed')).toMatch(/Microphone access was blocked/)
    expect(describeSpeechError('service-not-allowed')).toMatch(/Dictation/)
    expect(describeSpeechError('no-speech')).toMatch(/didn't hear/)
    expect(describeSpeechError('network')).toMatch(/could not be reached/)
    expect(describeSpeechError('audio-capture')).toMatch(/No microphone/)
    expect(describeSpeechError('something-new')).toMatch(/failed/)
  })
})
