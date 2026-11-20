/**
 * TVMaze summaries arrive as small HTML strings ("<p>Michael <b>tries</b>…</p>").
 * We convert them to plain text instead of rendering HTML, so nothing from the API
 * is ever injected into the page (no dangerouslySetInnerHTML).
 */

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  eacute: 'é',
  egrave: 'è',
  ntilde: 'ñ',
  uuml: 'ü',
  ouml: 'ö',
}

/** Decodes named (&amp;) and numeric (&#39; / &#x27;) HTML entities. Unknown ones are kept. */
export function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const isHex = code[1] === 'x' || code[1] === 'X'
      const value = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10)
      return Number.isFinite(value) && value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : match
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? match
  })
}

/**
 * Converts an HTML fragment to readable plain text.
 * Paragraphs become blank lines, <br> becomes a newline, all other tags are dropped.
 * @param {string|null|undefined} html
 * @returns {string}
 */
export function htmlToText(html) {
  if (!html) return ''
  const withoutBlocks = html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '') // drop script/style contents entirely
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])\s*>/gi, '\n\n')
    .replace(/<[^>]*>/g, '') // strip every remaining tag

  return decodeEntities(withoutBlocks)
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
