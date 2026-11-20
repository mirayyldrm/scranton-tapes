import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import PageHeader from './PageHeader'

/**
 * Temporary stand-in for sections that are built in a later phase of the project.
 * Keeps every route reachable (and titled) while the real page is being edited.
 */
export default function ComingSoon({ title, eyebrow }) {
  useDocumentTitle(title)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader eyebrow={eyebrow} title={title} />
      <div className="rounded-sm border-2 border-dashed border-rule bg-paper-dim p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-ink-soft">Editing bay</p>
        <p className="mt-2 text-lg text-ink">This reel is still being edited.</p>
      </div>
    </div>
  )
}
