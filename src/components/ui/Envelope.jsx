import { Link } from 'react-router'

/**
 * A Dundie award envelope. Sealed: a paper envelope with a wax seal.
 * Opened: the flap folds back and the winner slides up, followed by the other nominees.
 * When several candidates share the top score, all of them win: "It's a tie!".
 * Animations are CSS only; reduced-motion users see the result immediately.
 *
 * @param {{ award: { id: string, title: string, description: string,
 *                    winners: Array<{ name: string, to: string, stat: string }>,
 *                    nominees: Array<{ name: string, to: string, stat: string }> },
 *           opened: boolean, number: number }} props
 */
export default function Envelope({ award, opened, number }) {
  const { winners, nominees: others } = award
  const isTie = winners.length > 1
  const headingId = `dundie-${award.id}`

  return (
    <article aria-labelledby={headingId} className="flex h-full flex-col rounded-sm border border-rule bg-paper p-4 shadow-sm">
      <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-ink-soft">Envelope {number}</p>
      <h2 id={headingId} className="text-xl font-bold text-ink">
        {award.title}
      </h2>
      <p className="text-sm text-ink-soft">{award.description}</p>

      <div className="relative mt-4 flex-1 [perspective:900px]">
        {!opened && (
          <div aria-hidden="true" className="relative aspect-[3/2] rounded-sm border border-rule bg-fluorescent">
            {/* Envelope flap and wax seal */}
            <div className="absolute inset-x-0 top-0 h-3/5 bg-paper-dim [clip-path:polygon(0_0,100%_0,50%_100%)]" />
            <span className="absolute left-1/2 top-[52%] grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-rec font-mono text-xs font-bold text-paper shadow">
              DM
            </span>
            <span className="absolute bottom-3 left-0 right-0 text-center font-hand text-xl text-ink-soft">Sealed</span>
          </div>
        )}

        {opened && (
          <>
            {/* The flap folds back over the top and fades away */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 origin-top bg-paper-dim opacity-0 [clip-path:polygon(0_0,100%_0,50%_100%)] motion-safe:animate-flap-open motion-safe:opacity-100"
            />
            <div className="motion-safe:animate-reveal">
              {winners.length > 0 ? (
                <>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-corporate">
                    <span aria-hidden="true">🏆 </span>
                    {isTie ? "It's a tie! The Dundie goes to" : 'And the Dundie goes to'}
                  </p>
                  <ul className={isTie ? 'mt-1 space-y-2' : 'mt-1'}>
                    {winners.map((winner) => (
                      <li key={winner.to + winner.name}>
                        <Link to={winner.to} className="block text-2xl font-bold leading-tight text-ink hover:text-corporate hover:underline">
                          {winner.name}
                        </Link>
                        <p className="mt-1 font-mono text-xs text-ink-soft">{winner.stat}</p>
                      </li>
                    ))}
                  </ul>
                  {others.length > 0 && (
                    <div className="mt-4 border-t border-dashed border-rule pt-3">
                      <p className="text-xs text-ink-soft">Also nominated</p>
                      <ul className="mt-1 space-y-1 text-sm">
                        {others.map((nominee) => (
                          <li key={nominee.to + nominee.name}>
                            <Link to={nominee.to} className="font-medium text-ink hover:text-corporate hover:underline">
                              {nominee.name}
                            </Link>
                            <span className="ml-2 font-mono text-[11px] text-ink-soft">{nominee.stat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p className="rounded-sm border border-dashed border-rule p-4 text-ink-soft">
                  This envelope got lost in the mail: the data it needs could not be loaded.
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </article>
  )
}
