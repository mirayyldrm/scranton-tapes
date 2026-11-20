import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import LineChart from '../components/ui/charts/LineChart'
import EpisodeCodeLink from '../components/ui/EpisodeCodeLink'
import ErrorState from '../components/ui/ErrorState'
import OfficeStatusNote from '../components/ui/OfficeStatusNote'
import Photo from '../components/ui/Photo'
import ShreddedNotice from '../components/ui/ShreddedNotice'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import StatTile from '../components/ui/StatTile'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useEpisodeArchive, useSeasons } from '../hooks/useShowData'
import { ERAS } from '../utils/constants'
import { eraOf, parsePositiveInt } from '../utils/filters'
import { episodeCode, formatDate, formatNumber, formatRating, yearOf } from '../utils/format'
import { groupByCredit, summarizeEpisodes } from '../utils/stats'
import { sectionTitleStyles, textLinkStyles } from '../utils/styles'

const SERIES = [
  { key: 'tvmaze', label: 'TVMaze rating', color: 'var(--color-series-tvmaze)' },
  { key: 'imdb', label: 'IMDb rating', color: 'var(--color-series-imdb)' },
]

/** Writers or directors of the season with their episode counts. */
function CrewColumn({ title, people }) {
  return (
    <div>
      <h3 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-soft">{title}</h3>
      <ul className="divide-y divide-rule rounded-sm border border-rule bg-paper">
        {people.map((person) => (
          <li key={person.name} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="text-ink">{person.name}</span>
            <span className="font-mono text-xs text-ink-soft">
              {person.count} ep · IMDb {formatRating(person.averageImdb)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/**
 * Fiscal year (season) detail: averages, best episode, a hand-drawn ratings chart,
 * the season's writers and directors and the full episode list.
 */
export default function SeasonDetail() {
  const seasonNumber = parsePositiveInt(useParams().number)
  const seasons = useSeasons()
  const archive = useEpisodeArchive(seasonNumber ? [seasonNumber] : [])

  const season = seasons.data?.find((item) => item.number === seasonNumber)
  const episodes = useMemo(
    () => archive.data?.filter((episode) => episode.season === seasonNumber) ?? [],
    [archive.data, seasonNumber],
  )
  const summary = useMemo(() => summarizeEpisodes(episodes), [episodes])
  const writers = groupByCredit(summary.entries, 'writtenBy')
  const directors = groupByCredit(summary.entries, 'directedBy')
  const hasImdb = summary.entries.length > 0

  const notFound = !seasonNumber || (seasons.data && !season)
  useDocumentTitle(notFound ? 'Tape shredded' : `Season ${seasonNumber ?? ''}`)

  if (notFound) {
    return (
      <div className="px-4 py-12 sm:px-6">
        <ShreddedNotice
          title="This fiscal year has been shredded."
          message="The records room only holds the seasons that actually aired."
        />
      </div>
    )
  }

  const loading = seasons.loading || archive.loading
  const error = seasons.error ?? archive.error
  const previous = seasons.data?.find((item) => item.number === seasonNumber - 1)
  const next = seasons.data?.find((item) => item.number === seasonNumber + 1)

  const chartPoints = episodes.map((episode) => ({
    key: episode.id,
    xLabel: `E${episode.number}`,
    title: episode.name,
    values: { tvmaze: episode.rating, imdb: episode.office?.imdbRating ?? null },
  }))

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-6 font-mono text-xs uppercase tracking-wider text-ink-soft">
        <Link to="/seasons" className={textLinkStyles}>
          Fiscal years
        </Link>
        {' / '}
        <span aria-current="page">Season {seasonNumber}</span>
      </nav>

      {loading && !error && (
        <LoadingState label="Auditing the fiscal year…">
          <Skeleton className="h-40 w-full" />
        </LoadingState>
      )}
      {error && (
        <ErrorState
          error={error}
          onRetry={() => {
            seasons.retry()
            archive.retry()
          }}
        />
      )}

      {season && archive.data && (
        <article className="space-y-10">
          <header className="grid gap-6 border-b-2 border-ink pb-6 sm:grid-cols-[8rem_1fr]">
            <Photo image={season.image} alt={`Season ${season.number} poster`} fallback={`S${season.number}`} className="aspect-[2/3] w-32 rounded-sm border border-rule" />
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">
                Fiscal year {yearOf(season.premiereDate)} · {ERAS[eraOf(season.number)].label}
              </p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Season {season.number}</h1>
              <p className="mt-2 font-mono text-sm text-ink-soft">
                {formatDate(season.premiereDate)} – {formatDate(season.endDate)}
              </p>
              <div className="mt-3">
                <OfficeStatusNote office={archive.office} />
              </div>
            </div>
          </header>

          <section aria-label="Season figures" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatTile label="Episodes" value={summary.episodeCount} />
            <StatTile label="Avg. TVMaze rating" value={formatRating(summary.averageTvmaze)} />
            {hasImdb && <StatTile label="Avg. IMDb rating" value={formatRating(summary.averageImdb)} />}
            {hasImdb && <StatTile label="IMDb votes" value={formatNumber(summary.totalVotes)} />}
            {summary.bestEpisodes.length > 0 && (
              <StatTile
                label={`Best episode (${summary.bestBy === 'imdb' ? 'IMDb' : 'TVMaze'})${summary.bestEpisodes.length > 1 ? ' · tie' : ''}`}
                value={summary.bestEpisodes.map((episode) => episodeCode(episode.season, episode.number)).join(' & ')}
              >
                {summary.bestEpisodes.map((episode, index) => (
                  <span key={episode.id}>
                    {index > 0 && ' & '}
                    <Link to={`/episodes/${episode.id}`} className={textLinkStyles}>
                      {episode.name}
                    </Link>
                  </span>
                ))}
              </StatTile>
            )}
          </section>

          <section aria-labelledby="trend-title">
            <h2 id="trend-title" className={`mb-3 ${sectionTitleStyles}`}>
              Ratings by episode
            </h2>
            <div className="rounded-sm border border-rule bg-paper p-4">
              <LineChart
                points={chartPoints}
                series={hasImdb ? SERIES : SERIES.slice(0, 1)}
                ariaLabel={`Line chart of episode ratings in season ${season.number}`}
              />
            </div>
          </section>

          {hasImdb && (
            <section aria-labelledby="crew-title">
              <h2 id="crew-title" className={`mb-3 ${sectionTitleStyles}`}>
                Writers &amp; directors this year
              </h2>
              <div className="grid gap-6 md:grid-cols-2">
                <CrewColumn title="Writers" people={writers} />
                <CrewColumn title="Directors" people={directors} />
              </div>
            </section>
          )}

          <section aria-labelledby="episodes-title">
            <h2 id="episodes-title" className={`mb-3 ${sectionTitleStyles}`}>
              Episodes
            </h2>
            <div className="overflow-x-auto rounded-sm border border-rule">
              <table className="w-full min-w-[34rem] text-left text-sm">
                <thead className="bg-paper-dim font-mono text-[11px] uppercase tracking-wider text-ink-soft">
                  <tr>
                    <th scope="col" className="px-3 py-2">Episode</th>
                    <th scope="col" className="px-3 py-2">Aired</th>
                    <th scope="col" className="px-3 py-2 text-right">TVMaze</th>
                    {hasImdb && <th scope="col" className="px-3 py-2 text-right">IMDb</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule bg-paper">
                  {episodes.map((episode) => (
                    <tr key={episode.id}>
                      <td className="px-3 py-2">
                        <EpisodeCodeLink episode={episode} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-xs text-ink-soft">{formatDate(episode.airdate)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatRating(episode.rating)}</td>
                      {hasImdb && <td className="px-3 py-2 text-right font-mono">{formatRating(episode.office?.imdbRating)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <nav aria-label="Season navigation" className="flex flex-wrap justify-between gap-3">
            {previous ? (
              <Link to={`/seasons/${previous.number}`} className={textLinkStyles}>
                ← Season {previous.number}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={`/seasons/${next.number}`} className={textLinkStyles}>
                Season {next.number} →
              </Link>
            )}
          </nav>
        </article>
      )}
    </div>
  )
}
