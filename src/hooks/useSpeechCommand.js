import { useCallback, useEffect, useRef, useState } from 'react'
import { alternativesFrom, describeSpeechError, isSpeechSupported, matchVoiceCommand } from '../utils/voice'

const LISTEN_LIMIT_MS = 6000

const IDLE = { status: 'idle', heard: '', command: null, message: null }

/**
 * Push-to-talk voice commands with the browser's SpeechRecognition (webkit-prefixed in
 * Chrome, Edge and Safari; missing in Firefox, where `supported` is false).
 *
 * Browser differences handled here:
 * - start() must run synchronously inside the click (Safari refuses it after an await).
 * - A new recognition object per press: Safari misbehaves when one is reused.
 * - Interim results are checked too, and listening stops at the first known command.
 * - Safari does not always fire `end` after abort(), so state is reset here, and a 6 s
 *   timer ends every session no matter what.
 * The microphone is only used between start() and stop(); unmounting also stops it.
 *
 * @param {(command: ReturnType<typeof matchVoiceCommand>) => void} onCommand
 */
export function useSpeechCommand(onCommand) {
  const [state, setState] = useState(IDLE)
  const recognitionRef = useRef(null)
  const timerRef = useRef(null)
  const onCommandRef = useRef(onCommand)

  useEffect(() => {
    onCommandRef.current = onCommand
  })

  /** Ends the current session (if any) and releases the microphone. */
  const release = useCallback(() => {
    clearTimeout(timerRef.current)
    const recognition = recognitionRef.current
    recognitionRef.current = null
    if (!recognition) return
    recognition.onresult = null
    recognition.onerror = null
    recognition.onend = null
    try {
      recognition.abort()
    } catch {
      // already stopped
    }
  }, [])

  const stop = useCallback(() => {
    release()
    setState((current) => (current.status === 'listening' ? IDLE : current))
  }, [release])

  /** Call directly from a click handler. */
  const start = useCallback(() => {
    release()
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) return
    const recognition = new Recognition()
    recognition.lang = 'en-US' // commands are English even on a Turkish system
    recognition.interimResults = true
    recognition.maxAlternatives = 3
    recognition.continuous = false

    recognition.onresult = (event) => {
      const alternatives = alternativesFrom(event.results)
      const command = matchVoiceCommand(alternatives)
      const isFinal = Boolean(event.results[event.results.length - 1]?.isFinal)
      const heard = alternatives[0] ?? ''
      if (command.type !== 'unknown' || isFinal) {
        release()
        setState({ status: 'done', heard, command, message: null })
        if (command.type !== 'unknown') onCommandRef.current?.(command)
      } else {
        setState({ status: 'listening', heard, command: null, message: null })
      }
    }
    recognition.onerror = (event) => {
      if (event.error === 'aborted') return
      release()
      setState({ status: 'error', heard: '', command: null, message: describeSpeechError(event.error) })
    }
    recognition.onend = () => {
      release()
      setState((current) =>
        current.status !== 'listening'
          ? current
          : current.heard
            ? { status: 'done', heard: current.heard, command: matchVoiceCommand([current.heard]), message: null }
            : { status: 'error', heard: '', command: null, message: describeSpeechError('no-speech') },
      )
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      setState({ status: 'error', heard: '', command: null, message: describeSpeechError('start-failed') })
      return
    }
    setState({ status: 'listening', heard: '', command: null, message: null })
    timerRef.current = setTimeout(() => recognition.onend?.(), LISTEN_LIMIT_MS)
  }, [release])

  useEffect(() => release, [release]) // leaving: microphone off

  return { supported: isSpeechSupported(), ...state, start, stop }
}
