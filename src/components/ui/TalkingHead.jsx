import { useState } from 'react'
import { useFetch } from '../../hooks/useFetch'
import { getRandomQuote, resetOfficeOutage } from '../../services/officeApi'
import { buttonStyles } from '../../utils/styles'
import ErrorState from './ErrorState'
import LowerThird from './LowerThird'
import Photo from './Photo'
import { Skeleton } from './Skeleton'

/**
 * A random "talking head" interview clip from The Office API: the character's avatar,
 * a documentary lower third and the quote. "New take" draws another quote.
 * If the Office API is down, only this box shows an error; the rest of the page is unaffected.
 */
export default function TalkingHead() {
  const [take, setTake] = useState(1)
  const { data: quote, loading, error, retry } = useFetch(`office:quote:${take}`, ({ signal }) =>
    getRandomQuote({ signal, draw: take }),
  )

  return (
    <section aria-labelledby="talking-head-title" className="rounded-md border border-rule bg-paper-dim p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="talking-head-title" className="font-mono text-sm font-semibold uppercase tracking-[0.2em] text-ink">
          Talking head
        </h2>
        <p className="font-mono text-xs uppercase tracking-wider text-ink-soft">Take {take}</p>
      </div>

      {error ? (
        <div className="mt-4">
          <ErrorState
            compact
            title="Failed to load data"
            error={error}
            onRetry={() => {
              resetOfficeOutage()
              retry()
            }}
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-[13rem_1fr] sm:items-center" aria-busy={loading}>
          <div className="relative aspect-square overflow-hidden rounded-sm bg-ink">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <Photo src={quote.avatarUrl} alt={quote.character} className="h-full w-full" />
            )}
            {quote && !loading && (
              <LowerThird title={quote.character} subtitle="Dunder Mifflin Scranton" className="absolute bottom-3 left-0 right-6" />
            )}
          </div>

          {loading ? (
            <div className="space-y-3" role="status">
              <span className="sr-only">Loading a quote…</span>
              <Skeleton className="h-6 w-11/12" />
              <Skeleton className="h-6 w-9/12" />
              <Skeleton className="h-6 w-7/12" />
            </div>
          ) : (
            <figure>
              <blockquote className="text-xl font-medium leading-relaxed text-ink sm:text-2xl">
                <span aria-hidden="true" className="mr-1 font-hand text-4xl text-corporate">“</span>
                {quote.quote}
                <span aria-hidden="true" className="ml-1 font-hand text-4xl text-corporate">”</span>
              </blockquote>
              <figcaption className="mt-3 font-mono text-xs uppercase tracking-wider text-ink-soft">
                — {quote.character}
              </figcaption>
            </figure>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setTake((value) => value + 1)}
        disabled={loading}
        className={`mt-5 ${buttonStyles.secondary}`}
      >
        <span aria-hidden="true">🎬</span> New take
      </button>
    </section>
  )
}
