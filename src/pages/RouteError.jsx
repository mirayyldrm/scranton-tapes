import { Link, useNavigate, useRouteError } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

/**
 * Router error boundary: shown inside the Layout if a page crashes while rendering,
 * so the navbar stays usable instead of the whole site going blank.
 */
export default function RouteError() {
  const error = useRouteError()
  const navigate = useNavigate()
  useDocumentTitle('Tape jammed')

  return (
    <div role="alert" className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-rec">● Playback error</p>
      <h1 className="mt-2 text-3xl font-bold text-ink">The tape got jammed.</h1>
      <p className="mt-3 text-ink-soft">
        Something went wrong while playing this page. Rewinding usually helps.
      </p>
      {import.meta.env.DEV && error instanceof Error && (
        <pre className="mt-4 overflow-x-auto rounded-sm bg-paper-dim p-3 text-left text-xs text-ink-soft">
          {error.message}
        </pre>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate(0)}
          className="rounded-sm bg-corporate px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide text-on-corporate hover:bg-corporate-deep"
        >
          Rewind (reload)
        </button>
        <Link to="/" className="rounded-sm border border-ink px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide">
          Back to reception
        </Link>
      </div>
    </div>
  )
}
