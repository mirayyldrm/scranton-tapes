import { useId } from 'react'
import { Link } from 'react-router'
import { useLocalStore } from '../../hooks/useLocalStore'
import { resetSecrets, secretsStore } from '../../services/secretsStore'
import { countFound, SECRETS } from '../../utils/secrets'
import { buttonStyles, sectionTitleStyles, textLinkStyles } from '../../utils/styles'

/**
 * Where a hint points: another route, or a section of this page ('#floor-plan').
 * Anchors go through the router too: a plain <a href="#…"> scrolls, but the router's
 * scroll restoration then jumps back to the old position. A router link scrolls to the
 * section; focus is moved there by hand, as a plain anchor would do.
 */
function SecretLink({ link }) {
  const anchorId = link.to.startsWith('#') ? link.to.slice(1) : null
  return (
    <Link
      to={link.to}
      onClick={anchorId ? () => setTimeout(() => document.getElementById(anchorId)?.focus({ preventScroll: true }), 0) : undefined}
      className={`mt-1 inline-block text-sm ${textLinkStyles}`}
    >
      {link.label} <span aria-hidden="true">→</span>
    </Link>
  )
}

function SecretItem({ secret, found }) {
  return (
    <li
      className={`flex gap-3 rounded-sm border bg-paper p-3 ${found ? 'border-corporate/50' : 'border-dashed border-rule'}`}
    >
      {/* ☐ / ✓ box; the words for screen readers are in the title below */}
      <span
        aria-hidden="true"
        className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-sm border-2 text-sm font-bold ${
          found ? 'border-corporate bg-corporate text-on-corporate' : 'border-ink-soft text-transparent'
        }`}
      >
        ✓
      </span>
      <div className="min-w-0">
        <p className="font-semibold text-ink">
          <span className="sr-only">{found ? 'Found: ' : 'Not found yet: '}</span>
          {secret.title}
        </p>
        <p className="mt-0.5 text-sm leading-snug text-ink-soft">{secret.hint}</p>
        {secret.link && <SecretLink link={secret.link} />}
      </div>
    </li>
  )
}

/**
 * "Things to try in this office": the site's hidden features as a checklist on the Home
 * page, with hints, links and a "4/7 secrets found" counter. Each feature marks itself as
 * found where it happens; the list lives in localStorage and updates while you watch.
 */
export default function SecretsChecklist() {
  const found = useLocalStore(secretsStore)
  const counterId = useId()
  const count = countFound(found)
  const total = SECRETS.length
  const allFound = count === total

  return (
    <section aria-labelledby="secrets-title">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="secrets-title" className={sectionTitleStyles}>
          Things to try in this office
        </h2>
        <p className="font-mono text-xs text-ink-soft">Seven secrets are hidden around the archive.</p>
      </div>

      <div className="rounded-sm border border-rule bg-paper-dim p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p id={counterId} className="font-mono text-sm font-semibold uppercase tracking-wider text-ink">
            {count}/{total} secrets found
          </p>
          {/* Never disabled: focus would be lost the moment the list is reset */}
          <button type="button" onClick={resetSecrets} className={`${buttonStyles.ghost} text-xs`}>
            Reset the list
          </button>
        </div>
        <div
          role="progressbar"
          aria-labelledby={counterId}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={count}
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-fluorescent infinity:sunken infinity:rounded-none"
        >
          <div
            className="h-full rounded-full bg-corporate transition-[width] duration-300 infinity:rounded-none"
            style={{ width: `${Math.round((count / total) * 100)}%` }}
          />
        </div>
        {allFound && (
          <p className="mt-3 font-hand text-2xl text-ink">
            All seven! Dwight has added you to his list of trusted employees. It is a very short list.
          </p>
        )}

        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {SECRETS.map((secret) => (
            <SecretItem key={secret.id} secret={secret} found={found.includes(secret.id)} />
          ))}
        </ul>
      </div>
    </section>
  )
}
