/**
 * Shown when a request fails. Always says "Failed to load data" (clear), explains why
 * (the ApiError message), adds a little office humour, and offers a Retry button.
 * @param {{ error?: Error|null, onRetry?: () => void, title?: string, compact?: boolean }} props
 */
export default function ErrorState({ error, onRetry, title = 'Failed to load data', compact = false }) {
  return (
    <div
      role="alert"
      className={`rounded-sm border-2 border-dashed border-rec/50 bg-paper-dim ${compact ? 'p-4' : 'p-6 sm:p-8'}`}
    >
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-rec">● Signal lost</p>
      <h2 className={`mt-2 font-semibold text-ink ${compact ? 'text-lg' : 'text-2xl'}`}>{title}</h2>
      {error?.message && <p className="mt-2 text-ink-soft">{error.message}</p>}
      {!compact && (
        <p className="mt-1 text-sm italic text-ink-soft">
          Someone tripped over the camera cable. Our investigation points to Kevin.
        </p>
      )}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-sm bg-corporate px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide text-on-corporate hover:bg-corporate-deep"
        >
          <span aria-hidden="true">↻</span> Retry
        </button>
      )}
    </div>
  )
}
