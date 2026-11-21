/**
 * A single headline number with a label, e.g. "Avg. IMDb rating · 8.6".
 * `children` can add a small note or link under the value.
 * @param {{ label: string, value: import('react').ReactNode, children?: import('react').ReactNode }} props
 */
export default function StatTile({ label, value, children }) {
  return (
    <div className="parkour-item rounded-sm border border-rule bg-paper-dim p-4">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-ink">{value}</p>
      {children && <div className="mt-1 text-sm text-ink-soft">{children}</div>}
    </div>
  )
}
