import { useId, useState } from 'react'
import { useElementWidth } from '../../../hooks/useElementWidth'

/* Three crease patterns so neighbouring balls look crumpled differently */
const CREASES = [
  'M-0.55,-0.2 L-0.1,0.15 L0.5,-0.3 M-0.2,0.5 L0.15,0.1',
  'M-0.5,0.3 L0,-0.15 L0.45,0.35 M0.05,-0.55 L-0.1,-0.15',
  'M-0.45,-0.45 L0.05,0 L-0.2,0.5 M0.15,-0.1 L0.55,0.05',
]

/**
 * One crumpled paper ball, drawn at (cx, cy) with radius r.
 * Paper-coloured fill, ink outline and two crease lines.
 */
export function PaperBall({ cx, cy, r, variant = 0, highlighted = false }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle
        r={r}
        fill={highlighted ? 'var(--color-postit)' : 'var(--color-paper-dim)'}
        stroke="var(--color-ink-soft)"
        strokeWidth="1.2"
      />
      <path
        d={CREASES[variant % CREASES.length]}
        transform={`scale(${r})`}
        fill="none"
        stroke="var(--color-ink-soft)"
        strokeWidth={1 / r}
        strokeLinecap="round"
        opacity="0.7"
      />
    </g>
  )
}

/**
 * A horizontal "bar" made of paper balls (one ball per unit), used in leaderboards.
 * @param {{ count: number, label: string, radius?: number }} props
 */
export function PaperBallRow({ count, label, radius = 5 }) {
  const step = radius * 2 + 2
  const width = count * step
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${radius * 2 + 2}`}
      width={width}
      height={radius * 2 + 2}
      className="max-w-full"
    >
      {Array.from({ length: count }, (_, index) => (
        <PaperBall key={index} cx={radius + 1 + index * step} cy={radius + 1} r={radius} variant={index} />
      ))}
    </svg>
  )
}

const PADDING = { top: 26, right: 8, bottom: 30, left: 8 }

/**
 * Column chart whose columns are stacks of paper balls (one ball = one unit),
 * with the value on each column's cap, hover/keyboard tooltip and an optional marker.
 *
 * @param {object} props
 * @param {Array<{ key: string|number, label: string, value: number, title?: string, details?: string }>} props.columns
 * @param {string} props.ariaLabel
 * @param {string} [props.unit] e.g. "episodes"
 * @param {{ afterIndex: number, label: string }} [props.marker]
 * @param {number} [props.height]
 */
export function PaperBallColumns({ columns, ariaLabel, unit = 'items', marker, height = 340 }) {
  const [containerRef, width] = useElementWidth()
  const [activeIndex, setActiveIndex] = useState(null)
  const helpId = useId()

  const maxValue = Math.max(1, ...columns.map((column) => column.value))
  const innerWidth = Math.max(0, width - PADDING.left - PADDING.right)
  const innerHeight = height - PADDING.top - PADDING.bottom
  const slot = columns.length ? innerWidth / columns.length : 0
  // Balls shrink to fit both the column width and the tallest stack.
  const radius = Math.max(2, Math.min(7, (slot * 0.55) / 2, innerHeight / maxValue / 2))
  const centerX = (index) => PADDING.left + slot * index + slot / 2
  const baseline = PADDING.top + innerHeight

  function handleKeyDown(event) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const delta = event.key === 'ArrowRight' ? 1 : -1
    setActiveIndex((current) => Math.min(columns.length - 1, Math.max(0, (current ?? (delta > 0 ? -1 : columns.length)) + delta)))
  }

  const active = activeIndex != null ? columns[activeIndex] : null

  return (
    <div
      ref={containerRef}
      className="relative"
      tabIndex={0}
      role="group"
      aria-label={ariaLabel}
      aria-describedby={helpId}
      onKeyDown={handleKeyDown}
      onBlur={() => setActiveIndex(null)}
    >
      <p id={helpId} className="sr-only">
        Each paper ball is one {unit.replace(/s$/, '')}. Use the left and right arrow keys to read each column.
      </p>
      {width > 0 && (
        <svg width={width} height={height} aria-hidden="true" className="block font-mono">
          <line x1={PADDING.left} x2={width - PADDING.right} y1={baseline + 1} y2={baseline + 1} stroke="var(--color-rule)" />

          {marker && marker.afterIndex >= 0 && marker.afterIndex < columns.length - 1 && (
            <g>
              <line
                x1={PADDING.left + slot * (marker.afterIndex + 1)}
                x2={PADDING.left + slot * (marker.afterIndex + 1)}
                y1={PADDING.top - 18}
                y2={baseline}
                stroke="var(--color-rec)"
                strokeWidth="1.5"
              />
              <text x={PADDING.left + slot * (marker.afterIndex + 1) + 6} y={PADDING.top - 8} fontSize="11" fill="var(--color-ink)">
                {marker.label}
              </text>
            </g>
          )}

          {columns.map((column, index) => (
            <g key={column.key} opacity={active && activeIndex !== index ? 0.45 : 1}>
              {Array.from({ length: column.value }, (_, ball) => (
                <PaperBall
                  key={ball}
                  cx={centerX(index)}
                  cy={baseline - radius - ball * radius * 2}
                  r={radius}
                  variant={ball + index}
                  highlighted={activeIndex === index}
                />
              ))}
              <text x={centerX(index)} y={baseline - column.value * radius * 2 - 6} textAnchor="middle" fontSize="11" fill="var(--color-ink)">
                {column.value}
              </text>
              <text x={centerX(index)} y={height - 10} textAnchor="middle" fontSize="11" fill="var(--color-ink-soft)">
                {column.label}
              </text>
              {/* Hit area: the whole column slot */}
              <rect
                x={PADDING.left + slot * index}
                y={PADDING.top}
                width={slot}
                height={innerHeight}
                fill="transparent"
                onPointerEnter={() => setActiveIndex(index)}
                onPointerLeave={() => setActiveIndex(null)}
              />
            </g>
          ))}
        </svg>
      )}

      {active && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute top-2 z-10 w-48 -translate-x-1/2 rounded-sm border border-rule bg-paper px-3 py-2 text-xs shadow-lg"
          style={{ left: Math.min(Math.max(centerX(activeIndex), 100), Math.max(100, width - 100)) }}
        >
          <p className="font-mono font-semibold text-ink">{active.title ?? active.label}</p>
          <p className="text-ink">
            {active.value} {unit}
          </p>
          {active.details && <p className="text-ink-soft">{active.details}</p>}
        </div>
      )}
    </div>
  )
}
