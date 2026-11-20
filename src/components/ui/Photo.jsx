import { useState } from 'react'
import { initialsOf } from '../../utils/format'

/**
 * Image from an API with a graceful fallback: if there is no image, or it fails to load,
 * a paper-coloured placeholder with a label (or initials) is shown instead of a broken icon.
 *
 * @param {{ image?: { medium?: string, original?: string }|null, src?: string|null, alt: string,
 *           size?: 'medium'|'original', fallback?: string, className?: string, imgClassName?: string }} props
 */
export default function Photo({ image, src, alt, size = 'medium', fallback, className = '', imgClassName = '' }) {
  const url = src ?? image?.[size] ?? image?.medium ?? null
  // Remember which URL failed, so a new URL (e.g. after navigation) gets a fresh attempt.
  const [failedUrl, setFailedUrl] = useState(null)

  if (!url || failedUrl === url) {
    return (
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : 'true'}
        className={`grid place-items-center bg-fluorescent p-2 text-center font-mono text-xs uppercase tracking-wider text-ink-soft ${className}`}
      >
        {fallback ?? initialsOf(alt)}
      </div>
    )
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <img
        src={url}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(url)}
        className={`h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  )
}
