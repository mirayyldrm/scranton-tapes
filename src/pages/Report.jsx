import { useMemo } from 'react'
import { Link } from 'react-router'
import LineChart from '../components/ui/charts/LineChart'
import { PaperBallColumns, PaperBallRow } from '../components/ui/charts/PaperBalls'
import ScatterPlot from '../components/ui/charts/ScatterPlot'
import ErrorState from '../components/ui/ErrorState'
import OfficeStatusNote from '../components/ui/OfficeStatusNote'
import PageHeader from '../components/ui/PageHeader'
import { LoadingState, Skeleton } from '../components/ui/Skeleton'
import StatTile from '../components/ui/StatTile'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useGuestIndex } from '../hooks/useGuestIndex'
import { useCast, useEpisodeArchive } from '../hooks/useShowData'
import { LEADERBOARD_MIN_EPISODES, MICHAEL_LAST_SEASON } from '../utils/constants'
import { formatRating } from '../utils/format'
import { crewLink } from '../utils/people'
import { describeCorrelation, leaderboard, linearFit, pearson, summarizeEpisodes } from '../utils/stats'
import { sectionTitleStyles, textLinkStyles } from '../utils/styles'

const LEADERBOARD_SIZE = 10

const SERIES = [
  { key: 'tvmaze', label: 'TVMaze average', color: 'var(--color-series-tvmaze)' },
  { key: 'imdb', label: 'IMDb average', color: 'var(--color-series-imdb)' },
]

/** "−0.6" / "+0.2" with a real minus sign. */
function formatDelta(value) {
  if (value === null || value === undefined) return '–'
  const rounded = Math.round(value * 10) / 10
  return `${rounded > 0 ? '+' : rounded < 0 ? '−' : '±'}${Math.abs(rounded).toFixed(1)}`
}

/** Section wrapper with a consistent heading and intro line. */
function ReportSection({ id, title, intro, children }) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div>
        <h2 id={id} className={sectionTitleStyles}>
          {title}
        </h2>
        {intro && <p className="mt-1 max-w-3xl text-ink-soft">{intro}</p>}
      </div>
      {children}
    </section>
  )
}

/** Accessible table view of a chart's numbers, collapsed by default. */
function DataTable({ caption, headers, rows }) {
  return (
    <details className="rounded-sm border border-rule bg-paper-dim px-3 py-2 text-sm">
      <summary className="cursor-pointer font-mono text-xs uppercase tracking-wider text-ink-soft">Show the numbers</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {headers.map((header) => (
                <th key={header} scope="col" className="px-2 py-1 font-mono text-[11px] uppercase text-ink-soft">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-rule">
            {rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, index) => (
                  <td key={index} className="px-2 py-1 font-mono">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

/** Writers or directors ranked by average IMDb rating, with episode counts as paper-ball bars. */
function Leaderboard({ title, rows, linkFor }) {
  return (
    <div>
      <h3 className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink-soft">{title}</h3>
      <ol className="divide-y divide-rule rounded-sm border border-rule bg-paper">
        {rows.map((row, index) => (
          <li key={row.name} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-3 gap-y-1 px-3 py-2">
            <span className="font-mono text-xs text-ink-soft">{index + 1}</span>
            <Link to={linkFor(row)} className="font-medium text-ink hover:text-corporate hover:underline">
              {row.name}
            </Link>
            <span className="font-mono text-sm font-semibold text-ink">{formatRating(row.averageImdb)}</span>
            <span />
            <span className="col-span-2 flex items-center gap-2">
              <PaperBallRow count={row.count} label={`${row.count} episodes`} />
              <span className="font-mono text-[11px] text-ink-soft">{row.count} ep</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * Quarterly Report: "The Michael Effect" (season averages before and after Michael left),
 * episodes per fiscal year as paper-ball columns, writer/director leaderboards and the
 * correlation between TVMaze and IMDb ratings. Every chart is a hand-written SVG component.
 */
export default function Report() {
  useDocumentTitle('Quarterly Report')
  const archive = useEpisodeArchive()
  const cast = useCast()
  const guests = useGuestIndex()
  const episodes = archive.data

  const report = useMemo(() => {
    if (!episodes) return null
    const seasonNumbers = [...new Set(episodes.map((episode) => episode.season))].sort((a, b) => a - b)
    const seasons = seasonNumbers.map((number) => ({
      number,
      ...summarizeEpisodes(episodes.filter((episode) => episode.season === number)),
    }))
    const michaelEra = summarizeEpisodes(episodes.filter((episode) => episode.season <= MICHAEL_LAST_SEASON))
    const afterMichael = summarizeEpisodes(episodes.filter((episode) => episode.season > MICHAEL_LAST_SEASON))
    const entries = summarizeEpisodes(episodes).entries
    const xs = entries.map((entry) => entry.tvmazeRating)
    const ys = entries.map((entry) => entry.imdbRating)

    return {
      seasons,
      michaelEra,
      afterMichael,
      entries,
      correlation: pearson(xs, ys),
      trend: linearFit(xs, ys),
      writers: leaderboard(entries, 'writtenBy', LEADERBOARD_MIN_EPISODES).slice(0, LEADERBOARD_SIZE),
      directors: leaderboard(entries, 'directedBy', LEADERBOARD_MIN_EPISODES).slice(0, LEADERBOARD_SIZE),
    }
  }, [episodes])

  const hasImdb = Boolean(report?.entries.length)
  const linkForCrew = (row) => crewLink(row, cast.data, guests.index)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        eyebrow="Tape 007 · Conference room"
        title="Quarterly Report"
        description="Prepared for corporate. Every figure is computed live from TVMaze and The Office API; two-part episodes count once on IMDb."
      >
        <div className="mt-3">
          <OfficeStatusNote office={archive.office} />
        </div>
      </PageHeader>

      {archive.loading && (
        <LoadingState label="Crunching the numbers…">
          <Skeleton className="h-72 w-full" />
        </LoadingState>
      )}
      {archive.error && <ErrorState error={archive.error} onRetry={archive.retry} />}

      {report && (
        <div className="space-y-14">
          <ReportSection
            id="michael-effect"
            title="The Michael Effect"
            intro={`Average rating per season. The red line marks the end of season ${MICHAEL_LAST_SEASON}, when Michael Scott left Scranton.`}
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatTile label="Michael Era · TVMaze" value={formatRating(report.michaelEra.averageTvmaze)} />
              <StatTile label="After Michael · TVMaze" value={formatRating(report.afterMichael.averageTvmaze)}>
                Change {formatDelta(report.afterMichael.averageTvmaze - report.michaelEra.averageTvmaze)}
              </StatTile>
              {hasImdb && <StatTile label="Michael Era · IMDb" value={formatRating(report.michaelEra.averageImdb)} />}
              {hasImdb && (
                <StatTile label="After Michael · IMDb" value={formatRating(report.afterMichael.averageImdb)}>
                  Change {formatDelta(report.afterMichael.averageImdb - report.michaelEra.averageImdb)}
                </StatTile>
              )}
            </div>
            <div className="rounded-sm border border-rule bg-paper p-4">
              <LineChart
                points={report.seasons.map((season) => ({
                  key: season.number,
                  xLabel: `S${season.number}`,
                  title: `Season ${season.number}`,
                  values: { tvmaze: season.averageTvmaze, imdb: season.averageImdb },
                }))}
                series={hasImdb ? SERIES : SERIES.slice(0, 1)}
                marker={{ afterIndex: MICHAEL_LAST_SEASON - 1, label: 'Michael leaves' }}
                ariaLabel="Line chart of average ratings per season, with a marker where Michael leaves"
                height={260}
              />
            </div>
            <DataTable
              caption="Average ratings per season"
              headers={['Season', 'Episodes', 'TVMaze', 'IMDb']}
              rows={report.seasons.map((season) => [
                `S${season.number}`,
                season.episodeCount,
                formatRating(season.averageTvmaze),
                formatRating(season.averageImdb),
              ])}
            />
          </ReportSection>

          <ReportSection
            id="output"
            title="Output per fiscal year"
            intro="Episodes filmed each season. Every crumpled paper ball is one episode (TVMaze counts both halves of a two-parter)."
          >
            <div className="rounded-sm border border-rule bg-paper p-4">
              <PaperBallColumns
                columns={report.seasons.map((season) => ({
                  key: season.number,
                  label: `S${season.number}`,
                  title: `Season ${season.number}`,
                  value: season.episodeCount,
                  details: hasImdb ? `Avg. IMDb ${formatRating(season.averageImdb)}` : undefined,
                }))}
                unit="episodes"
                marker={{ afterIndex: MICHAEL_LAST_SEASON - 1, label: 'Michael leaves' }}
                ariaLabel="Paper-ball column chart of episodes per season"
              />
            </div>
          </ReportSection>

          {hasImdb && (
            <ReportSection
              id="leaderboards"
              title="Writer & director leaderboards"
              intro={`Ranked by average IMDb rating. Only people with at least ${LEADERBOARD_MIN_EPISODES} episodes qualify; the paper balls show how many episodes each one made.`}
            >
              <div className="grid gap-6 lg:grid-cols-2">
                <Leaderboard title="Writers" rows={report.writers} linkFor={linkForCrew} />
                <Leaderboard title="Directors" rows={report.directors} linkFor={linkForCrew} />
              </div>
            </ReportSection>
          )}

          {hasImdb && (
            <ReportSection
              id="correlation"
              title="Do TVMaze and IMDb agree?"
              intro="Each dot is one episode: its TVMaze rating against its IMDb rating. The line is the least-squares trend."
            >
              <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
                <div className="rounded-sm border border-rule bg-paper p-4">
                  <ScatterPlot
                    points={report.entries.map((entry) => ({
                      key: entry.key,
                      x: entry.tvmazeRating,
                      y: entry.imdbRating,
                      title: entry.title,
                      to: `/episodes/${entry.episodes[0].id}`,
                    }))}
                    trend={report.trend}
                    xLabel="TVMaze rating"
                    yLabel="IMDb rating"
                    ariaLabel="Scatter plot of TVMaze rating against IMDb rating per episode"
                  />
                </div>
                <div className="space-y-4">
                  <StatTile label="Correlation coefficient (r)" value={report.correlation === null ? '–' : report.correlation.toFixed(2)}>
                    A {describeCorrelation(report.correlation)} across {report.entries.length} episodes.
                  </StatTile>
                  <p className="text-sm text-ink-soft">
                    r runs from −1 to 1. Close to 1 means episodes that one site loves, the other usually loves too.{' '}
                    <Link to="/episodes?sort=imdb" className={textLinkStyles}>
                      See the IMDb ranking
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </ReportSection>
          )}
        </div>
      )}
    </div>
  )
}
