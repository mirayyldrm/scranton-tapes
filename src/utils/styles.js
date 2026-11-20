/**
 * Shared Tailwind class strings, so buttons and form controls look identical everywhere
 * without repeating long class lists in every component.
 */

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50'

export const buttonStyles = {
  primary: `${buttonBase} bg-corporate text-on-corporate hover:bg-corporate-deep`,
  secondary: `${buttonBase} border border-ink text-ink hover:bg-fluorescent`,
  ghost: `${buttonBase} text-corporate hover:bg-fluorescent`,
}

export const fieldStyles =
  'w-full rounded-sm border border-rule bg-paper px-3 py-2 text-ink placeholder:text-ink-soft/70 focus:border-corporate'

export const labelStyles = 'mb-1 block font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-soft'

/** Inline text link inside paragraphs. */
export const textLinkStyles =
  'font-medium text-corporate underline decoration-rule underline-offset-2 hover:decoration-corporate'

/** Section heading used inside pages (below the PageHeader h1). */
export const sectionTitleStyles = 'font-mono text-sm font-semibold uppercase tracking-[0.2em] text-ink'
