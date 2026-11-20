/**
 * Documentary "lower third" caption: the name banner shown under a talking head.
 * @param {{ title: string, subtitle?: string, className?: string }} props
 */
export default function LowerThird({ title, subtitle, className = '' }) {
  return (
    <div className={`inline-block max-w-full border-l-4 border-rec bg-ink/90 px-3 py-1.5 text-paper shadow-md ${className}`}>
      <p className="truncate text-base font-semibold leading-tight sm:text-lg">{title}</p>
      {subtitle && (
        <p className="truncate font-mono text-[11px] uppercase tracking-wider opacity-80">{subtitle}</p>
      )}
    </div>
  )
}
