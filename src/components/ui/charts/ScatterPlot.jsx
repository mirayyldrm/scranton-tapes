import { useId, useState } from 'react'
import { useNavigate } from 'react-router'
import { useElementWidth } from '../../../hooks/useElementWidth'

const PADDING = { top: 16, right: 16, bottom: 44, left: 48 }

/** Rounds a value range outwards to half-point steps. */
function niceRange(values) {
  return [Math.floor(Math.min(...values) * 2) / 2, Math.ceil(Math.max(...values) * 2) / 2]
}

function ticks([min, max]) {
  const step = max - min > 3 ? 1 : 0.5
  const list = []
  for (let value = min; value <= max + 1e-9; value += step) list.push(Number(value.toFixed(2)))
  return list
}

/**
 * Hand-drawn SVG scatter plot with an optional least-squares trend line.
 * Hover (or arrow keys) highlights the nearest point and shows a tooltip; Enter opens it.
 *
 * @param {object} props
 * @param {Array<{ key: string|number, x: number, y: number, title: string, to?: string }>} props.points
 * @param {string} props.xLabel
 * @param {string} props.yLabel
 * @param {string} props.ariaLabel
 * @param {{ slope: number, intercept: number }|null} [props.trend]
 * @param {number} [props.height]
 */
export default function ScatterPlot({ points, xLabel, yLabel, ariaLabel, trend, height = 340 }) {
  const [containerRef, width] = useElementWidth()
  const [activeIndex, setActiveIndex] = useState(null)
  const navigate = useNavigate()
  const helpId = useId()

  // Keyboard order: left to right
  const ordered = [...points].sort((a, b) => a.x - b.x || a.y - b.y)
  const xDomain = niceRange(points.map((point) => point.x))
  const yDomain = niceRange(points.map((point) => point.y))
  const innerWidth = Math.max(0, width - PADDING.left - PADDING.right)
  const innerHeight = height - PADDING.top - PADDING.bottom
  const sx = (value) => PADDING.left + ((value - xDomain[0]) / (xDomain[1] - xDomain[0])) * innerWidth
  const sy = (value) => PADDING.top + innerHeight - ((value - yDomain[0]) / (yDomain[1] - yDomain[0])) * innerHeight

  function nearestIndex(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    const mx = event.clientX - rect.left
    const my = event.clientY - rect.top
    let best = null
    let bestDistance = Infinity
    ordered.forEach((point, index) => {
      const distance = (sx(point.x) - mx) ** 2 + (sy(point.y) - my) ** 2
      if (distance < bestDistance) {
        bestDistance = distance
        best = index
      }
    })
    return bestDistance < 30 ** 2 ? best : null
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const delta = event.key === 'ArrowRight' ? 1 : -1
      setActiveIndex((current) => Math.min(ordered.length - 1, Math.max(0, (current ?? (delta > 0 ? -1 : ordered.length)) + delta)))
    } else if (event.key === 'Enter' && activeIndex != null && ordered[activeIndex].to) {
      navigate(ordered[activeIndex].to)
    }
  }

  const active = activeIndex != null ? ordered[activeIndex] : null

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
        Use the left and right arrow keys to move between episodes, and Enter to open one.
      </p>
      {width > 0 && points.length > 0 && (
        <svg width={width} height={height} aria-hidden="true" className="block font-mono">
          {ticks(yDomain).map((tick) => (
            <g key={`y${tick}`}>
              <line x1={PADDING.left} x2={width - PADDING.right} y1={sy(tick)} y2={sy(tick)} stroke="var(--color-rule)" />
              <text x={PADDING.left - 8} y={sy(tick)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--color-ink-soft)">
                {tick}
              </text>
            </g>
          ))}
          {ticks(xDomain).map((tick) => (
            <text key={`x${tick}`} x={sx(tick)} y={PADDING.top + innerHeight + 18} textAnchor="middle" fontSize="11" fill="var(--color-ink-soft)">
              {tick}
            </text>
          ))}
          <text x={PADDING.left + innerWidth / 2} y={height - 4} textAnchor="middle" fontSize="11" fill="var(--color-ink)">
            {xLabel}
          </text>
          <text
            transform={`translate(12 ${PADDING.top + innerHeight / 2}) rotate(-90)`}
            textAnchor="middle"
            fontSize="11"
            fill="var(--color-ink)"
          >
            {yLabel}
          </text>

          {trend && (
            <line
              x1={sx(xDomain[0])}
              x2={sx(xDomain[1])}
              y1={sy(trend.slope * xDomain[0] + trend.intercept)}
              y2={sy(trend.slope * xDomain[1] + trend.intercept)}
              stroke="var(--color-ink-soft)"
              strokeWidth="1.5"
            />
          )}

          {ordered.map((point, index) => (
            <circle
              key={point.key}
              cx={sx(point.x)}
              cy={sy(point.y)}
              r={index === activeIndex ? 6 : 4}
              fill="var(--color-series-tvmaze)"
              fillOpacity={index === activeIndex ? 1 : 0.75}
              stroke="var(--color-paper)"
              strokeWidth="2"
            />
          ))}

          <rect
            x={PADDING.left}
            y={PADDING.top}
            width={innerWidth}
            height={innerHeight}
            fill="transparent"
            style={{ cursor: active?.to ? 'pointer' : 'default' }}
            onPointerMove={(event) => setActiveIndex(nearestIndex(event))}
            onPointerLeave={() => setActiveIndex(null)}
            onClick={() => active?.to && navigate(active.to)}
          />
        </svg>
      )}

      {active && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute z-10 w-52 -translate-x-1/2 -translate-y-full rounded-sm border border-rule bg-paper px-3 py-2 text-xs shadow-lg"
          style={{ left: Math.min(Math.max(sx(active.x), 110), Math.max(110, width - 110)), top: sy(active.y) - 10 }}
        >
          <p className="font-semibold text-ink">{active.title}</p>
          <p className="font-mono text-ink-soft">
            {xLabel}: {active.x.toFixed(1)} · {yLabel}: {active.y.toFixed(1)}
          </p>
        </div>
      )}
    </div>
  )
}
