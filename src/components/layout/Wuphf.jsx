import { useEffect, useEffectEvent } from 'react'

const AUTO_DISMISS_MS = 9000

/** The navbar button that sends a WUPHF. */
export function WuphfButton({ onWuphf }) {
  return (
    <button
      type="button"
      onClick={onWuphf}
      title="Send a WUPHF to everyone, everywhere"
      className="rounded-sm border border-rule px-2 py-1.5 font-mono text-xs font-bold tracking-wider text-rec hover:bg-fluorescent sm:px-2.5 infinity:bevel infinity:bg-[#d4d0c8]"
    >
      WUPHF!
    </button>
  )
}

function WuphfToast({ item, onDismiss }) {
  // Each notification removes itself after a while.
  const dismissSelf = useEffectEvent(() => onDismiss(item.id))
  useEffect(() => {
    const timer = setTimeout(dismissSelf, AUTO_DISMISS_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <li className="pointer-events-auto flex items-start gap-3 rounded-sm border border-rule bg-paper p-3 shadow-lg motion-safe:animate-toast-in">
      <span aria-hidden="true" className="text-xl leading-none">
        {item.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-rec">WUPHF via {item.channel}</p>
        <p className="text-sm text-ink">{item.message}</p>
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label={`Dismiss the ${item.channel} WUPHF`}
        className="grid h-6 w-6 shrink-0 place-items-center rounded-sm text-ink-soft hover:bg-fluorescent hover:text-ink"
      >
        <span aria-hidden="true">✕</span>
      </button>
    </li>
  )
}

/**
 * Stack of WUPHF notifications in the top-right corner. Each one can be dismissed,
 * "Dismiss all" clears them, Escape clears them too, and they fade out on their own.
 */
export function WuphfToasts({ items, onDismiss, onDismissAll }) {
  const hasItems = items.length > 0
  const dismissAllOnEscape = useEffectEvent((event) => {
    if (event.key === 'Escape') onDismissAll()
  })

  useEffect(() => {
    if (!hasItems) return undefined
    window.addEventListener('keydown', dismissAllOnEscape)
    return () => window.removeEventListener('keydown', dismissAllOnEscape)
  }, [hasItems])

  return (
    <section
      aria-label="WUPHF notifications"
      aria-live="polite"
      className="pointer-events-none fixed right-3 top-16 z-[55] w-80 max-w-[calc(100%-1.5rem)]"
    >
      {hasItems && (
        <>
          <div className="pointer-events-auto mb-2 flex justify-end">
            <button
              type="button"
              onClick={onDismissAll}
              className="rounded-sm bg-ink px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-paper hover:bg-ink/80"
            >
              Dismiss all (Esc)
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <WuphfToast key={item.id} item={item} onDismiss={onDismiss} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
