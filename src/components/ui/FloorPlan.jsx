import { Link } from 'react-router'
import { BULLPEN, ROOMS } from '../../utils/constants'
import { pluralize } from '../../utils/format'
import FireAlarmButton from './fireDrill/FireAlarmButton'

/** Finds the TVMaze episode configured as "filmed here" for a room. */
function findEpisode(episodes, filmedHere) {
  if (!filmedHere || !episodes) return null
  return episodes.find((episode) => episode.season === filmedHere.season && episode.number === filmedHere.number) ?? null
}

const noteLinkClass =
  'relative z-10 self-start rounded-sm border border-dashed border-blueprint-line/60 px-2 py-0.5 font-mono text-[11px] text-blueprint-ink hover:bg-blueprint-line/20'

/**
 * One room: the whole card is a link to a site section (stretched link), and the small
 * "Filmed here" note (and an optional extra link) are separate links. They sit above the
 * stretched link (z-10), so the links are siblings rather than invalid nested <a> elements.
 */
function Room({ room, episode, note }) {
  return (
    <div
      data-area={room.area}
      className="parkour-item relative flex min-h-28 flex-col justify-between gap-3 rounded-sm border-2 border-blueprint-line/70 bg-blueprint/40 p-3 transition-colors focus-within:border-blueprint-ink hover:border-blueprint-ink hover:bg-blueprint-line/10"
    >
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-blueprint-line">{room.section}</p>
        <Link
          to={room.to}
          className="mt-1 block font-mono text-base font-semibold uppercase tracking-wider text-blueprint-ink after:absolute after:inset-0 after:content-[''] focus-visible:outline-none sm:text-lg"
        >
          {room.name}
        </Link>
      </div>
      {(episode || room.extraLink) && (
        <div className="flex flex-wrap gap-2">
          {episode && (
            <Link to={`/episodes/${episode.id}`} className={noteLinkClass}>
              <span aria-hidden="true">🎬 </span>Filmed here: {episode.name}
            </Link>
          )}
          {room.extraLink && (
            <Link to={room.extraLink.to} className={noteLinkClass}>
              <span aria-hidden="true">{room.extraLink.emoji} </span>
              {room.extraLink.label}
            </Link>
          )}
        </div>
      )}
      {note && <p className="font-mono text-[11px] text-blueprint-line">{note}</p>}
    </div>
  )
}

/** The open-plan bullpen: desks (decoration only) and the fire alarm pull station. */
function Bullpen({ episode }) {
  return (
    <div data-area="bullpen" className="flex flex-col justify-between gap-3 rounded-sm border-2 border-dashed border-blueprint-line/40 p-3">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-blueprint-line">Bullpen</p>
        <div aria-hidden="true" className="mt-3 hidden grid-cols-4 gap-3 lg:grid">
          {Array.from({ length: 8 }, (_, index) => (
            <span key={index} className="h-7 rounded-[2px] border border-blueprint-line/50" />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <p className="max-w-56 text-xs text-blueprint-ink">Smell smoke? Pull the alarm to start Dwight&apos;s fire drill.</p>
          {episode && (
            <Link to={`/episodes/${episode.id}`} className={noteLinkClass}>
              <span aria-hidden="true">🎬 </span>Filmed here: {episode.name}
            </Link>
          )}
        </div>
        <FireAlarmButton />
      </div>
    </div>
  )
}

/**
 * Blueprint of the Scranton office, used as the Home page's main navigation.
 * Layout comes from the .floor-plan grid areas in index.css (single column on phones).
 * @param {{ episodes?: object[], seasonCount?: number }} props
 */
export default function FloorPlan({ episodes, seasonCount }) {
  return (
    <nav aria-label="Office floor plan" className="floor-plan blueprint-grid rounded-md border-4 border-blueprint p-3 shadow-inner sm:p-4">
      {ROOMS.map((room) => (
        <Room
          key={room.id}
          room={room}
          episode={findEpisode(episodes, room.filmedHere)}
          note={room.id === 'records' && seasonCount ? `${pluralize(seasonCount, 'fiscal year')} on file` : null}
        />
      ))}
      {/* The bullpen: decorative desks plus the fire alarm for Dwight's fire drill */}
      <Bullpen episode={findEpisode(episodes, BULLPEN.filmedHere)} />
    </nav>
  )
}
