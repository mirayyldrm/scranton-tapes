import { Link } from 'react-router'

const STRIP_COUNT = 14

/**
 * "This tape has been shredded." A sheet of paper whose lower half is cut into strips.
 * Used by the 404 page and by detail pages when an id does not exist.
 * @param {{ title?: string, message?: string }} props
 */
export default function ShreddedNotice({
  title = 'This tape has been shredded.',
  message = 'Whatever was recorded here is gone. Dwight insists it was a security measure.',
}) {
  return (
    <div className="mx-auto max-w-xl py-6 text-center">
      <div className="mx-auto w-64 sm:w-72" aria-hidden="true">
        <div className="rounded-t-sm border border-b-0 border-rule bg-paper-dim px-5 pb-4 pt-5 text-left shadow-sm">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-ink-soft">Tape log · Item #404</p>
          <div className="mt-3 space-y-2">
            <div className="h-1.5 w-11/12 rounded bg-rule" />
            <div className="h-1.5 w-9/12 rounded bg-rule" />
            <div className="h-1.5 w-10/12 rounded bg-rule" />
          </div>
        </div>
        <div className="flex h-24 gap-[3px]">
          {Array.from({ length: STRIP_COUNT }, (_, index) => (
            <span
              key={index}
              className="flex-1 border border-t-0 border-rule bg-paper-dim"
              style={{
                // Deterministic "random" strip lengths and tilts
                height: `${60 + ((index * 37) % 40)}%`,
                transform: `rotate(${((index * 53) % 9) - 4}deg)`,
                transformOrigin: 'top center',
              }}
            />
          ))}
        </div>
      </div>

      <h1 className="mt-8 text-3xl font-bold tracking-tight text-ink">{title}</h1>
      <p className="mt-3 text-ink-soft">{message}</p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="rounded-sm bg-corporate px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide text-on-corporate hover:bg-corporate-deep"
        >
          Back to reception
        </Link>
        <Link
          to="/episodes"
          className="rounded-sm border border-ink px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide text-ink hover:bg-fluorescent"
        >
          Footage archive
        </Link>
      </div>
    </div>
  )
}
