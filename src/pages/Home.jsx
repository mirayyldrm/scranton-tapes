import { useEffect } from 'react'
import ErrorState from '../components/ui/ErrorState'
import FloorPlan from '../components/ui/FloorPlan'
import SecretsChecklist from '../components/ui/SecretsChecklist'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import TalkingHead from '../components/ui/TalkingHead'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEpisodes, useSeasons, useShow } from '../hooks/useShowData'
import { startOfficePrefetch } from '../services/officeSeasonStore'
import { formatDate, formatRating, pluralize } from '../utils/format'
import { sectionTitleStyles } from '../utils/styles'

/** Splits plain text into paragraphs (htmlToText separates paragraphs with a blank line). */
function Paragraphs({ text }) {
  return text
    .split('\n\n')
    .filter(Boolean)
    .map((paragraph, index) => <p key={index}>{paragraph}</p>)
}

/** The show's "case file": poster, key facts and the TVMaze summary. */
function ShowCaseFile({ show, episodeCount }) {
  const facts = [
    ['Premiered', formatDate(show.premiered)],
    ['Final episode', formatDate(show.ended)],
    ['Network', show.network ?? 'Unknown'],
    ['Genre', show.genres.join(', ') || 'Unknown'],
    ['TVMaze rating', `${formatRating(show.rating)} / 10`],
    ['Archive size', episodeCount ? pluralize(episodeCount, 'episode') : '…'],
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

/**
 * Home page: introduction to the universe, the office floor plan (main navigation), the
 * "Things to try in this office" checklist, a random talking-head quote and the show's case file.
 * Once the TVMaze data is in, it starts warming the IMDb cache in the background.
 */
export default function Home() {
  useDocumentTitle()
  const show = useShow()
  const episodes = useEpisodes()
  const seasons = useSeasons()

  const homeReady = Boolean(show.data && episodes.data)
  useEffect(() => {
    if (homeReady) startOfficePrefetch()
  }, [homeReady])

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
      <section className="max-w-3xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">
          Tape 001 · Orientation
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-ink sm:text-5xl">The Scranton Tapes</h1>
        <p className="mt-4 text-lg leading-relaxed text-ink-soft">
          For nine years a documentary crew followed the employees of Dunder Mifflin Paper Company in Scranton,
          Pennsylvania. This is their footage archive: every episode, every employee, every visitor who signed the
          guest book, and the numbers behind it all. Pick a room to start the tour.
        </p>
      </section>

      {/* tabIndex -1: the "Find the bullpen" hint in the checklist moves focus here */}
      <section id="floor-plan" tabIndex={-1} aria-labelledby="floor-plan-title" className="scroll-mt-24 focus:outline-none">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="floor-plan-title" className={sectionTitleStyles}>
            Floor plan · Scranton branch
          </h2>
          <p className="font-mono text-xs text-ink-soft">Each room opens a section of the archive.</p>
        </div>
        <FloorPlan episodes={episodes.data} seasonCount={seasons.data?.length} />
      </section>

      <SecretsChecklist />

      <TalkingHead />

      <section aria-labelledby="case-file-title">
        <h2 id="case-file-title" className={`mb-3 ${sectionTitleStyles}`}>
          The show
        </h2>
        {show.loading && <CaseFileSkeleton />}
        {show.error && <ErrorState error={show.error} onRetry={show.retry} />}
        {show.data && <ShowCaseFile show={show.data} episodeCount={episodes.data?.length} />}
      </section>
    </div>
  )
}
