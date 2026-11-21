import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useSpeechCommand } from '../../hooks/useSpeechCommand'
import { infinityToggleStyles } from '../../utils/styles'

/** Examples shown in the help balloon (every room and page name works, see utils/voice.js). */
const EXAMPLES = ['Parkour!', 'Dundies', 'Report', 'Casino', 'Visitors', 'Season three', "Michael's office", 'Break room']

const PRIVACY_NOTE =
  "Your browser's speech service may send the recording to its maker's servers to turn it into text. This site never stores or sends it."

const roundButton = 'grid h-9 w-9 place-items-center rounded-full border text-lg leading-none transition'

/** The silent alternative to saying "parkour": same animation, no microphone. */
export function DoParkourButton({ onParkour }) {
  return (
    <button
      type="button"
      onClick={onParkour}
      aria-label="Do parkour"
      title="Do parkour (no microphone needed)"
      className={`${roundButton} border-rule hover:bg-fluorescent ${infinityToggleStyles}`}
    >
      <span aria-hidden="true">🤸</span>
    </button>
  )
}

function StatusLine({ speech }) {
  if (speech.status === 'listening') {
    return (
      <p className="flex items-center gap-2 font-semibold text-ink">
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-rec motion-safe:animate-rec-blink" />
        Listening… {speech.heard && <span className="font-normal text-ink-soft">“{speech.heard}”</span>}
      </p>
    )
  }
  if (speech.status === 'error') return <p className="text-ink">{speech.message}</p>
  if (speech.status === 'done') {
    const { command } = speech
    if (command?.type === 'parkour') return <p className="text-ink">Heard “{speech.heard}”. PARKOUR!</p>
    if (command?.type === 'navigate') return <p className="text-ink">Heard “{speech.heard}”. Opening {command.label}…</p>
    return (
      <p className="text-ink">
        Heard “{speech.heard}”, but that is not a command. Try one of these:
      </p>
    )
  }
  return <p className="text-ink">Press the microphone and say a command.</p>
}

/**
 * Microphone button with a help balloon. Pressing it opens the balloon and starts a short
 * listening session (push to talk); the balloon lists the commands and says honestly that
 * the browser's speech service may process the audio on its maker's servers.
 * Pressing it again, Escape, clicking outside or changing page stops listening.
 * Rendered only where speech recognition exists (not in Firefox).
 */
export default function VoiceControl({ onParkour }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)
  const panelId = useId()

  const speech = useSpeechCommand((command) => {
    setOpen(false)
    if (command.type === 'parkour') onParkour()
    else navigate(command.to)
  })

  function close() {
    speech.stop()
    setOpen(false)
  }

  function handleMicClick() {
    if (speech.status === 'listening') {
      close()
      return
    }
    setOpen(true)
    speech.start() // synchronously inside the click, as Safari requires
  }

  // Changing page always switches the microphone off.
  const stopOnNavigation = useEffectEvent(() => speech.stop())
  useEffect(() => {
    stopOnNavigation()
  }, [pathname])

  // While the balloon is open: Escape and clicks outside close it.
  const onKeyDown = useEffectEvent((event) => event.key === 'Escape' && close())
  const onPointerDown = useEffectEvent((event) => {
    if (!containerRef.current?.contains(event.target)) close()
  })
  useEffect(() => {
    if (!open) return undefined
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open])

  if (!speech.supported) return null
  const listening = speech.status === 'listening'

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleMicClick}
        aria-label={listening ? 'Stop listening' : 'Voice commands'}
        aria-expanded={open}
        aria-controls={panelId}
        title="Voice commands (uses your browser's speech service)"
        className={`${roundButton} relative ${listening ? 'border-rec bg-rec/15' : 'border-rule hover:bg-fluorescent'} ${infinityToggleStyles}`}
      >
        <span aria-hidden="true">🎤</span>
        {listening && (
          <span aria-hidden="true" className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-rec motion-safe:animate-rec-blink" />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label="Voice commands"
          className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-md border border-rule bg-paper p-4 text-sm shadow-xl"
        >
          <div aria-live="polite">
            <StatusLine speech={speech} />
          </div>

          <p className="mt-3 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-soft">Try saying</p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {EXAMPLES.map((example) => (
              <li key={example} className="rounded-full border border-rule px-2 py-0.5 text-xs text-ink">
                {example}
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs leading-snug text-ink-soft">
            <span aria-hidden="true">🔒 </span>
            {PRIVACY_NOTE}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={listening ? close : () => speech.start()}
              className="rounded-sm border border-ink px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-ink hover:bg-fluorescent infinity:bevel infinity:bg-[#d4d0c8]"
            >
              {listening ? 'Stop listening' : 'Listen again'}
            </button>
            <button
              type="button"
              onClick={() => {
                close()
                onParkour()
              }}
              className="rounded-sm px-2 py-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-corporate hover:bg-fluorescent"
            >
              <span aria-hidden="true">🤸 </span>Do parkour
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
