import { Link } from 'react-router'
import Photo from './Photo'

/**
 * Employee ID badge (used on the Employees page). On hover the photo slowly zooms in,
 * like the documentary camera pushing in on a face; reduced-motion users get no zoom.
 *
 * @param {{ personId: number, name: string, actor: string, image?: object|null,
 *           tag: string, badgeNumber?: number|string }} props
 */
export default function IdBadge({ personId, name, actor, image, tag, badgeNumber }) {
  return (
    <Link
      to={`/people/${personId}`}
      className="parkour-item group relative mt-3 flex h-full flex-col rounded-lg border border-rule bg-paper shadow-sm transition-shadow hover:shadow-lg"
    >
      {/* Lanyard clip */}
      <span aria-hidden="true" className="absolute left-1/2 top-0 h-5 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-rule bg-paper-dim">
        <span className="absolute left-1/2 top-1/2 h-1.5 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rule" />
      </span>

      <div className="rounded-t-lg bg-corporate px-3 pb-2 pt-4 text-on-corporate">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.25em]">Dunder Mifflin</p>
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] opacity-80">Scranton branch · Staff ID</p>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-3">
        <Photo
          image={image}
          alt={`${name}, played by ${actor}`}
          className="aspect-square w-full rounded-sm border border-rule"
          imgClassName="transition-transform duration-[4000ms] ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="flex-1">
          <h3 className="text-lg font-bold leading-tight text-ink group-hover:text-corporate">{name}</h3>
          <p className="text-sm text-ink-soft">Played by {actor}</p>
        </div>
        <div className="flex items-center justify-between border-t border-dashed border-rule pt-2 font-mono text-[10px] uppercase tracking-wider text-ink-soft">
          <span className="rounded-sm bg-fluorescent px-1.5 py-0.5 text-ink">{tag}</span>
          {badgeNumber != null && <span>ID {badgeNumber}</span>}
        </div>
      </div>
    </Link>
  )
}
