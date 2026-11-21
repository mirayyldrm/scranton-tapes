/**
 * Fire alarm and "drill complete" sounds, synthesised with the Web Audio API (no audio files).
 *
 * Browser notes:
 * - The AudioContext must be created (and resumed) inside the click that pulls the alarm;
 *   Safari and iOS keep it silent otherwise. Older Safari only has webkitAudioContext.
 * - Tones are scheduled on the audio clock (setValueAtTime) instead of with timers, so they
 *   stay steady even when the main thread is busy drawing smoke.
 * - On an iPhone in silent mode Web Audio is muted by the system; the drill still works.
 */

const VOLUME = 0.12 // clearly audible on laptop speakers; square waves are loud, so not more
const ALARM_SECONDS = 4

/** An object with the same methods that does nothing (no Web Audio support). */
const SILENT = { ring() {}, ding() {}, setMuted() {}, close() {} }

/** Call from a click handler. Returns `{ ring, ding, setMuted, close }`. */
export function createAlarm() {
  const AudioContextClass = typeof window === 'undefined' ? null : (window.AudioContext ?? window.webkitAudioContext)
  if (!AudioContextClass) return SILENT

  let context
  try {
    context = new AudioContextClass()
  } catch {
    return SILENT
  }
  context.resume?.().catch(() => {}) // must happen during the click on Safari/iOS

  const master = context.createGain()
  master.gain.value = VOLUME
  master.connect(context.destination)
  let alarm = null

  return {
    /** Two-tone alarm (880 / 660 Hz) for a few seconds, then it stops by itself. */
    ring(seconds = ALARM_SECONDS) {
      const now = context.currentTime
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'square'
      for (let t = 0; t < seconds; t += 0.5) oscillator.frequency.setValueAtTime(t % 1 === 0 ? 880 : 660, now + t)
      envelope.gain.setValueAtTime(0, now)
      envelope.gain.linearRampToValueAtTime(1, now + 0.02)
      envelope.gain.setValueAtTime(1, now + seconds - 0.15)
      envelope.gain.linearRampToValueAtTime(0, now + seconds)
      oscillator.connect(envelope).connect(master)
      oscillator.start(now)
      oscillator.stop(now + seconds)
      alarm = oscillator
    },

    /** Short bright "ding" when the drill is complete. */
    ding() {
      const now = context.currentTime
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(1320, now)
      envelope.gain.setValueAtTime(0, now)
      envelope.gain.linearRampToValueAtTime(2, now + 0.01) // peak 0.24 overall
      envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.9)
      oscillator.connect(envelope).connect(master)
      oscillator.start(now)
      oscillator.stop(now + 0.9)
    },

    setMuted(muted) {
      master.gain.setValueAtTime(muted ? 0 : VOLUME, context.currentTime)
    },

    /** Stops everything and releases the audio device. */
    close() {
      try {
        alarm?.stop()
      } catch {
        // already stopped
      }
      context.close?.().catch(() => {})
    },
  }
}
