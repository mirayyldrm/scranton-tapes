import { Link } from 'react-router'
import { useWatched } from '../../hooks/useWatched'
import { COLLECTIONS } from '../../utils/constants'
import { isInCollection } from '../../utils/filters'
import { episodeCode, formatDate } from '../../utils/format'
import Photo from './Photo'
import RatingBadge from './RatingBadge'

/**
 * Episode card styled as a labelled VHS cassette: the still frame is the tape window,
 * the title is hand-written on the label, ratings sit underneath. Watched tapes get a stamp.
 * @param {{ episode: object }} props merged episode (TVMaze + optional `office`)
 */
export default function TapeCard({ episode }) {
  const code = episodeCode(episode.season, episode.number)
  const collections = Object.entries(COLLECTIONS).filter(([id]) => isInCollection(episode, id))
  const watched = useWatched().isWatched(episode.id)

  return (
    <Link
      to={`/episodes/${episode.id}`}
      className="parkour-item group flex h-full flex-col rounded-md bg-ink p-2 shadow-md transition-transform duration-200 hover:-translate-y-1 motion-reduce:hover:translate-y-0"
    >
      <div className="relative aspect-video overflow-hidden rounded-sm">
        <Photo
          image={episode.image}
          alt=""
          fallback="No still frame on file"
          className="h-full w-full"
          imgClassName="transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
        />
        <span className="absolute left-2 top-2 rounded-sm bg-ink/85 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-paper">
          {code}
        </span>
        {watched && (
          <span className="absolute bottom-2 left-2 rounded-sm bg-corporate px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-on-corporate">
            <span aria-hidden="true">✓ </span>Watched
          </span>
        )}
        {collections.length > 0 && (
          <span className="absolute right-2 top-2 flex gap-1 rounded-sm bg-paper/90 px-1.5 py-0.5 text-sm">
            {collections.map(([id, collection]) => (
              <span key={id} role="img" aria-label={`${collection.label} episode`}>
                {collection.emoji}
              </span>
            ))}
          </span>
        )}
      </div>

      <div className="mt-2 flex flex-1 flex-col rounded-sm bg-paper px-3 pb-3 pt-2">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-ink-soft">
          <span>Season {episode.season}</span>
          <span>{formatDate(episode.airdate)}</span>
        </div>
        <h3 className="mt-1 line-clamp-2 font-hand text-[1.6rem] leading-7 text-ink group-hover:text-corporate">
          {episode.name}
        </h3>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-3">
          <RatingBadge source="TVMaze" value={episode.rating} />
          <RatingBadge source="IMDb" value={episode.office?.imdbRating} />
        </div>
      </div>

      {/* Cassette reels, purely decorative */}
      <div aria-hidden="true" className="flex items-center justify-between px-8 pb-1 pt-2">
        <span className="h-3.5 w-3.5 rounded-full border-2 border-paper/40" />
        <span className="h-1 w-16 rounded-full bg-paper/20" />
        <span className="h-3.5 w-3.5 rounded-full border-2 border-paper/40" />
      </div>
    </Link>
  )
}
