/**
 * Shared Tailwind class strings, so buttons and form controls look identical everywhere
 * without repeating long class lists in every component.
 */

const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-sm px-4 py-2 font-mono text-sm font-semibold uppercase tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50 infinity:bevel infinity:font-sans infinity:normal-case infinity:tracking-normal'

/** Grey raised face used by secondary controls in Infinity mode. */
const infinityFace = 'infinity:bg-[#d4d0c8] infinity:text-[#111111] infinity:hover:bg-[#e4e1da]'

export const buttonStyles = {
  primary: `${buttonBase} bg-corporate text-on-corporate hover:bg-corporate-deep`,
  secondary: `${buttonBase} border border-ink text-ink hover:bg-fluorescent ${infinityFace}`,
  ghost: `${buttonBase} text-corporate hover:bg-fluorescent ${infinityFace}`,
}

export const fieldStyles =
  'w-full rounded-sm border border-rule bg-paper px-3 py-2 text-ink placeholder:text-ink-soft/70 focus:border-corporate infinity:sunken'

export const labelStyles = 'mb-1 block font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-soft'

/** Inline text link inside paragraphs. */
export const textLinkStyles =
  'font-medium text-corporate underline decoration-rule underline-offset-2 hover:decoration-corporate infinity:text-[#0000cc] infinity:decoration-[#0000cc] infinity:visited:text-[#551a8b] infinity:visited:decoration-[#551a8b]'

/** Section heading used inside pages (below the PageHeader h1). */
export const sectionTitleStyles =
  'font-mono text-sm font-semibold uppercase tracking-[0.2em] text-ink infinity:title-bar infinity:font-sans infinity:tracking-normal'

/** Shared look for the Infinity-mode faces of small square toggle buttons. */
export const infinityToggleStyles = `infinity:bevel ${infinityFace}`
