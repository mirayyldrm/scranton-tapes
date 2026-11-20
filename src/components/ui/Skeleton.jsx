import FactTicker from './FactTicker'

/**
 * Grey placeholder block shown while content loads. Decorative only (aria-hidden):
 * pair it with a LoadingState or another role="status" element for screen readers.
 */
export function Skeleton({ className = '' }) {
  return <div aria-hidden="true" className={`rounded-sm bg-fluorescent motion-safe:animate-shimmer ${className}`} />
}

/**
 * Accessible loading wrapper: announces "Loading…" politely, shows a rotating "FACT:" line
 * and renders skeleton children.
 * @param {{ label?: string, children?: import('react').ReactNode }} props
 */
export function LoadingState({ label = 'Loading footage…', children }) {
  return (
    <div role="status" aria-live="polite">
      <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-ink-soft">
        <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 rounded-full bg-rec motion-safe:animate-rec-blink" />
        {label}
      </p>
      <FactTicker />
      {children}
    </div>
  )
}
