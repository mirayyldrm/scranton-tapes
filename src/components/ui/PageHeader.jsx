/**
 * Consistent page heading styled like a tape label: a small "eyebrow" line
 * (e.g. "Tape 002 · Listing"), the page title and an optional description.
 * @param {{ eyebrow?: string, title: string, description?: import('react').ReactNode, children?: import('react').ReactNode }} props
 */
export default function PageHeader({ eyebrow, title, description, children }) {
  return (
    <header className="mb-8 border-b-2 border-ink pb-5">
      {eyebrow && (
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-corporate">{eyebrow}</p>
      )}
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl infinity:title-bar infinity:tracking-normal">
        {title}
      </h1>
      {description && <p className="mt-2 max-w-2xl text-ink-soft">{description}</p>}
      {children}
    </header>
  )
}
