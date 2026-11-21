import { Link } from 'react-router'
import ErrorState from '../components/ui/ErrorState'
import OfficeStatusNote from '../components/ui/OfficeStatusNote'
import PageHeader from '../components/ui/PageHeader'
import Photo from '../components/ui/Photo'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEpisodeArchive, useSeasons } from '../hooks/useShowData'
import { ERAS } from '../utils/constants'
import { eraOf } from '../utils/filters'
import { formatDate, formatRating, pluralize, yearOf } from '../utils/format'
import { summarizeEpisodes } from '../utils/stats'

/** One season presented as a fiscal-year report cover. */
function FiscalYearCard({ season, summary }) {
  const era = ERAS[eraOf(season.number)]
  return (
    <Link
      to={`/seasons/${season.number}`}
      className="parkour-item group grid h-full grid-cols-[6rem_1fr] gap-4 rounded-sm border border-rule bg-paper p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <Photo image={season.image} alt="" fallback={`S${season.number}`} className="aspect-[2/3] w-24 rounded-sm border border-rule" />
      <div className="flex flex-col">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">
          FY {yearOf(season.premiereDate) ?? '????'}
        </p>
        <h2 className="text-2xl font-bold text-ink group-hover:text-corporate">Season {season.number}</h2>
        <p className="font-mono text-[11px] text-ink-soft">
          {formatDate(season.premiereDate)} – {formatDate(season.endDate)}
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
          <div>
            <dt className="text-[11px] text-ink-soft">Episodes</dt>
            <dd className="font-semibold text-ink">{summary.episodeCount}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-soft">TVMaze</dt>
            <dd className="font-semibold text-ink">{formatRating(summary.averageTvmaze)}</dd>
          </div>
          <div>
            <dt className="text-[11px] text-ink-soft">IMDb</dt>
            <dd className="font-semibold text-ink">{formatRating(summary.averageImdb)}</dd>
          </div>
        </dl>
        <p className="mt-auto pt-3">
          <span className="rounded-sm bg-fluorescent px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink">
            {era.label}
          </span>
        </p>
      </div>
    </Link>
  )
}

/** Fiscal Years: every season with its dates, episode count and average ratings. */
export default function Seasons() {
  useDocumentTitle('Fiscal Years')
  const seasons = useSeasons()
  const archive = useEpisodeArchive()

  const loading = seasons.loading || archive.loading
  const error = seasons.error ?? archive.error
  const retry = () => {
    seasons.retry()
    archive.retry()
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 004 · Records room"
        title="Fiscal Years"
        description={`Each season filed as a fiscal year${seasons.data ? `: ${pluralize(seasons.data.length, 'report')} on the shelf` : ''}. Averages count a two-part episode once on IMDb.`}
      >
        <div className="mt-3">
          <OfficeStatusNote office={archive.office} />
        </div>
      </PageHeader>

      {loading && !error && (
        <LoadingState label="Opening the filing cabinet…">
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-48" />
            ))}
          </div>
        </LoadingState>
      )}
      {error && <ErrorState error={error} onRetry={retry} />}

      {seasons.data && archive.data && (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {seasons.data.map((season) => (
            <li key={season.id}>
              <FiscalYearCard
                season={season}
                summary={summarizeEpisodes(archive.data.filter((episode) => episode.season === season.number))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
