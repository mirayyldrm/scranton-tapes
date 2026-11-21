import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createAlarm } from '../../../services/alarmSound'
import { markSecretFound } from '../../../services/secretsStore'

// The drill (smoke, camera pipeline, image processing) is only downloaded when someone
// actually pulls the alarm, which keeps it out of the main bundle.
const FireDrill = lazy(() => import('./FireDrill'))

/**
 * Red fire alarm pull station on the floor plan. Pulling it (click, tap, Enter or Space)
 * sounds the alarm and starts Dwight's Fire Drill. The sound is created inside the click,
 * because Safari and iOS only allow audio that starts from a user gesture.
 */
export default function FireAlarmButton() {
  const [alarm, setAlarm] = useState(null) // the running drill's sound; null = no drill
  const buttonRef = useRef(null)

  // Close the sound when the drill ends or the page is left. This effect lives here, not in
  // FireDrill: StrictMode mounts a new component, unmounts it and mounts it again in
  // development, and that test unmount used to close the AudioContext the moment the drill
  // opened, so no alarm or ding was ever heard. This button mounts long before an alarm
  // exists, so the effect only runs when `alarm` really changes.
  useEffect(() => {
    if (!alarm) return undefined
    return () => alarm.close()
  }, [alarm])

  function pull() {
    const sound = createAlarm()
    sound.ring()
    setAlarm(sound)
    markSecretFound('fire-drill')
  }

  function endDrill() {
    setAlarm(null)
    // Back to the alarm once the dialog is gone (Safari does not focus buttons on click,
    // so the dialog cannot always restore focus by itself).
    setTimeout(() => buttonRef.current?.focus(), 0)
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={pull}
        aria-label="Pull the fire alarm (starts Dwight's fire drill)"
        className="group relative z-10 flex w-24 shrink-0 flex-col items-center rounded-md border-2 border-[#7a1a14] bg-[#c4302b] px-2 pb-2 pt-1.5 text-white shadow-md transition-colors hover:bg-[#d23a2e]"
      >
        <span className="font-mono text-[11px] font-bold tracking-[0.25em]">FIRE</span>
        <span
          aria-hidden="true"
          className="mt-1 grid h-6 w-14 place-items-center rounded-sm bg-white font-mono text-[10px] font-bold text-[#a8170f] shadow transition-transform group-hover:translate-y-0.5 group-active:translate-y-1.5 motion-reduce:transition-none"
        >
          PULL ▼
        </span>
        <span className="mt-1 font-mono text-[9px] uppercase tracking-wider">Pull down</span>
      </button>
      {alarm && (
        <Suspense fallback={null}>
          <FireDrill alarm={alarm} onClose={endDrill} />
        </Suspense>
      )}
    </>
  )
}
