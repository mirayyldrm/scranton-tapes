import ErrorState from '../components/ui/ErrorState'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useFetch } from '../hooks/useFetch'
import { getShow } from '../services/tvmaze'
import { formatDate, formatRating } from '../utils/format'

/** Splits plain text into paragraphs (htmlToText separates paragraphs with a blank line). */
function Paragraphs({ text, className = '' }) {
  return text
    .split('\n\n')
    .filter(Boolean)
    .map((paragraph, index) => (
      <p key={index} className={className}>
        {paragraph}
      </p>
    ))
}

/** The show's "case file": poster, key facts and the TVMaze summary. */
function ShowCaseFile({ show }) {
  const facts = [
    ['Premiered', formatDate(show.premiered)],
    ['Final episode', formatDate(show.ended)],
    ['Network', show.network ?? 'Unknown'],
    ['Genre', show.genres.join(', ') || 'Unknown'],
    ['TVMaze rating', `${formatRating(show.rating)} / 10`],
    ['Status', show.status],
  ]

  return (
    <article className="grid gap-6 rounded-sm border border-rule bg-paper-dim p-5 sm:grid-cols-[auto_1fr] sm:p-6">
      {show.image && (
        <img
          src={show.image.medium}
          alt={`Poster of ${show.name}`}
          width={210}
          height={295}
          className="w-40 rounded-sm border border-rule shadow-sm sm:w-52"
        />
      )}
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-ink-soft">Case file · {show.name}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-soft">{label}</dt>
              <dd className="font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 space-y-3 leading-relaxed text-ink">
          <Paragraphs text={show.summary} />
        </div>
      </div>
    </article>
  )
}

function CaseFileSkeleton() {
  return (
    <LoadingState label="Loading the case file…">
      <div className="grid gap-6 rounded-sm border border-rule bg-paper-dim p-6 sm:grid-cols-[auto_1fr]">
        <Skeleton className="h-64 w-40 sm:w-52" />
        <div className="space-y-3">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-10/12" />
          <Skeleton className="h-4 w-9/12" />
        </div>
      </div>
    </LoadingState>
  )
}

/** Home page: short introduction to the universe and the show's case file from TVMaze. */
export default function Home() {
  useDocumentTitle()
  const { data: show, loading, error, retry } = useFetch('show', ({ signal }) => getShow({ signal }))

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <section className="mb-10 max-w-3xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">
          Tape 001 · Orientation
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-ink sm:text-5xl">The Scranton Tapes</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          For nine years a documentary crew followed the employees of Dunder Mifflin Paper Company in Scranton,
          Pennsylvania. This is their footage archive: every episode, every employee, every visitor who signed the
          guest book, and the numbers behind it all.
        </p>
      </section>

      <section aria-label="Show case file">
        {loading && <CaseFileSkeleton />}
        {error && <ErrorState error={error} onRetry={retry} />}
        {show && <ShowCaseFile show={show} />}
      </section>
    </div>
  )
}
