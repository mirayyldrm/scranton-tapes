import { useId, useState } from 'react'
import { useElementWidth } from '../../../hooks/useElementWidth'

const PADDING = { top: 18, right: 14, bottom: 30, left: 38 }
const MIN_X_LABEL_GAP = 44 // px between x-axis labels

/** Rounds the data range outwards to "nice" half-point steps. */
function niceDomain(values) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const lower = Math.floor((min - 0.1) * 2) / 2
  const upper = Math.ceil((max + 0.1) * 2) / 2
  return [lower, upper === lower ? upper + 0.5 : upper]
}

function ticksFor([min, max]) {
  const step = max - min > 2.5 ? 1 : 0.5
  const ticks = []
  for (let value = Math.ceil(min / step) * step; value <= max + 1e-9; value += step) ticks.push(Number(value.toFixed(2)))
  return ticks
}

/** SVG path for one series; missing values break the line instead of dropping to zero. */
function linePath(points, key, x, y) {
  let path = ''
  let drawing = false
  points.forEach((point, index) => {
    const value = point.values[key]
    if (value == null) {
      drawing = false
      return
    }
    path += `${drawing ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)} `
    drawing = true
  })
  return path.trim()
}

/**
 * Hand-drawn SVG line chart (no chart library). One shared y-axis, 2px lines,
 * recessive gridlines, a legend, a crosshair + tooltip on hover, and arrow-key
 * inspection for keyboard users. Optionally marks a moment between two points
 * (e.g. "Michael leaves").
 *
 * @param {object} props
 * @param {Array<{ key: string|number, xLabel: string, title?: string, values: Record<string, number|null> }>} props.points
 * @param {Array<{ key: string, label: string, color: string }>} props.series
 * @param {string} props.ariaLabel  short description of what the chart shows
 * @param {{ afterIndex: number, label: string }} [props.marker]
 * @param {number} [props.height]
 * @param {(value: number) => string} [props.formatValue]
 */
export default function LineChart({ points, series, ariaLabel, marker, height = 220, formatValue = (v) => v.toFixed(1) }) {
  const [containerRef, width] = useElementWidth()
  const [activeIndex, setActiveIndex] = useState(null)
  const helpId = useId()

  const allValues = points.flatMap((point) => series.map((item) => point.values[item.key])).filter((v) => v != null)
  const domain = allValues.length ? niceDomain(allValues) : [0, 10]
  const innerWidth = Math.max(0, width - PADDING.left - PADDING.right)
  const innerHeight = height - PADDING.top - PADDING.bottom
  const step = points.length > 1 ? innerWidth / (points.length - 1) : 0
  const x = (index) => PADDING.left + (points.length > 1 ? index * step : innerWidth / 2)
  const y = (value) => PADDING.top + innerHeight - ((value - domain[0]) / (domain[1] - domain[0])) * innerHeight
  const labelEvery = Math.max(1, Math.ceil(MIN_X_LABEL_GAP / Math.max(step, 1)))

  function indexFromPointer(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    const raw = points.length > 1 ? (event.clientX - rect.left - PADDING.left) / step : 0
    return Math.min(points.length - 1, Math.max(0, Math.round(raw)))
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const delta = event.key === 'ArrowRight' ? 1 : -1
      setActiveIndex((current) => Math.min(points.length - 1, Math.max(0, (current ?? (delta > 0 ? -1 : points.length)) + delta)))
    } else if (event.key === 'Escape') {
      setActiveIndex(null)
    }
  }

  const active = activeIndex != null ? points[activeIndex] : null
  const tooltipLeft = active ? Math.min(Math.max(x(activeIndex), 90), Math.max(90, width - 90)) : 0

  return (
    <div>
      {/* Legend: always present for two or more series */}
      {series.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-4 text-sm text-ink-soft">
          {series.map((item) => (
            <li key={item.key} className="flex items-center gap-2">
              <span aria-hidden="true" className="h-0.5 w-5 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </li>
          ))}
        </ul>
      )}

      <div
        ref={containerRef}
        className="relative rounded-sm focus-visible:outline-offset-4"
        tabIndex={0}
        role="group"
        aria-label={ariaLabel}
        aria-describedby={helpId}
        onKeyDown={handleKeyDown}
        onBlur={() => setActiveIndex(null)}
      >
        <p id={helpId} className="sr-only">
          Use the left and right arrow keys to read each value.
        </p>

        {width > 0 && (
          <svg width={width} height={height} aria-hidden="true" className="block overflow-visible font-mono">
            {/* Gridlines + y ticks */}
            {ticksFor(domain).map((tick) => (
              <g key={tick}>
                <line x1={PADDING.left} x2={width - PADDING.right} y1={y(tick)} y2={y(tick)} stroke="var(--color-rule)" strokeWidth="1" />
                <text x={PADDING.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" fontSize="11" fill="var(--color-ink-soft)">
                  {tick}
                </text>
              </g>
            ))}

            {/* X labels (thinned so they never collide) */}
            {points.map((point, index) =>
              index % labelEvery === 0 || index === points.length - 1 ? (
                <text key={point.key} x={x(index)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--color-ink-soft)">
                  {point.xLabel}
                </text>
              ) : null,
            )}

            {marker && marker.afterIndex >= 0 && marker.afterIndex < points.length - 1 && (
              <g>
                <line
                  x1={(x(marker.afterIndex) + x(marker.afterIndex + 1)) / 2}
                  x2={(x(marker.afterIndex) + x(marker.afterIndex + 1)) / 2}
                  y1={PADDING.top - 6}
                  y2={PADDING.top + innerHeight}
                  stroke="var(--color-rec)"
                  strokeWidth="1.5"
                />
                <text
                  x={(x(marker.afterIndex) + x(marker.afterIndex + 1)) / 2 + 6}
                  y={PADDING.top}
                  fontSize="11"
                  fill="var(--color-ink)"
                >
                  {marker.label}
                </text>
              </g>
            )}

            {series.map((item) => (
              <path
                key={item.key}
                d={linePath(points, item.key, x, y)}
                fill="none"
                stroke={item.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {active && (
              <g>
                <line x1={x(activeIndex)} x2={x(activeIndex)} y1={PADDING.top} y2={PADDING.top + innerHeight} stroke="var(--color-ink-soft)" strokeWidth="1" />
                {series.map((item) =>
                  active.values[item.key] == null ? null : (
                    <circle
                      key={item.key}
                      cx={x(activeIndex)}
                      cy={y(active.values[item.key])}
                      r="4.5"
                      fill={item.color}
                      stroke="var(--color-paper)"
                      strokeWidth="2"
                    />
                  ),
                )}
              </g>
            )}

            {/* Hit area for the pointer: the whole plot, larger than any mark */}
            <rect
              x={PADDING.left - step / 2}
              y={PADDING.top}
              width={innerWidth + step}
              height={innerHeight}
              fill="transparent"
              onPointerMove={(event) => setActiveIndex(indexFromPointer(event))}
              onPointerLeave={() => setActiveIndex(null)}
            />
          </svg>
        )}

        {active && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 -translate-y-full rounded-sm border border-rule bg-paper px-3 py-2 text-xs shadow-lg"
            style={{ left: tooltipLeft }}
          >
            <p className="font-mono font-semibold text-ink">{active.xLabel}</p>
            {active.title && <p className="mb-1 truncate text-ink-soft">{active.title}</p>}
            {series.map((item) => (
              <p key={item.key} className="flex items-center justify-between gap-2 text-ink">
                <span className="flex items-center gap-1.5">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                  {item.label}
                </span>
                <span className="font-mono font-semibold">
                  {active.values[item.key] == null ? '–' : formatValue(active.values[item.key])}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
