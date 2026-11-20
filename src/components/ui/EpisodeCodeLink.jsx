import { Link } from 'react-router'
import { episodeCode } from '../../utils/format'

/**
 * Compact episode reference: "S02E05 · Halloween", linking to the episode page.
 * @param {{ episode: { id: number, name: string, season: number, number: number }, className?: string }} props
 */
export default function EpisodeCodeLink({ episode, className = '' }) {
  return (
    <Link to={`/episodes/${episode.id}`} className={`group inline-flex items-baseline gap-2 ${className}`}>
      <span className="font-mono text-xs font-semibold text-ink-soft">{episodeCode(episode.season, episode.number)}</span>
      <span className="font-medium text-ink underline decoration-rule underline-offset-2 group-hover:text-corporate group-hover:decoration-corporate">
        {episode.name}
      </span>
    </Link>
  )
}
