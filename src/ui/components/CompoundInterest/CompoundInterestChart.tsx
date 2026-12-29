import { useLayoutEffect, useRef, useState } from 'react'
import { formatBRLPtBR, formatCompactBRLPtBR } from '../../../domain/compoundFormatting'

export interface ChartPoint {
  label: string
  shortLabel: string
  total: number
  interest: number
}

const WIDTH = 640
const HEIGHT = 280
const MARGIN = { top: 16, right: 16, bottom: 40, left: 96 }
const PLOT_WIDTH = WIDTH - MARGIN.left - MARGIN.right
const PLOT_HEIGHT = HEIGHT - MARGIN.top - MARGIN.bottom

function niceMax(value: number): number {
  if (value <= 0) return 1
  const exponent = Math.floor(Math.log10(value))
  const fraction = value / 10 ** exponent
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10
  return nice * 10 ** exponent
}

function linePath(points: ChartPoint[], valueOf: (point: ChartPoint) => number, xAt: (index: number) => number, yAt: (value: number) => number): string {
  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${xAt(index).toFixed(2)} ${yAt(valueOf(point)).toFixed(2)}`)
    .join(' ')
}

export function CompoundInterestChart({
  points,
  xAxisLabel,
}: {
  points: ChartPoint[]
  xAxisLabel: string
}) {
  const [active, setActive] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const tooltipRef = useRef<HTMLDivElement>(null)

  const maxValue = niceMax(Math.max(...points.map((point) => point.total), 0))
  const xAt = (index: number) =>
    points.length === 1
      ? MARGIN.left + PLOT_WIDTH / 2
      : MARGIN.left + (index / (points.length - 1)) * PLOT_WIDTH
  const yAt = (value: number) => MARGIN.top + PLOT_HEIGHT - (value / maxValue) * PLOT_HEIGHT

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ratio * maxValue)
  const tickIndexes = new Set<number>([0, points.length - 1])
  const step = Math.max(1, Math.ceil((points.length - 1) / 5))
  for (let i = step; i < points.length - 1; i += step) tickIndexes.add(i)

  function handlePointer(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    if (rect.width === 0) return
    const xSvg = ((e.clientX - rect.left) / rect.width) * WIDTH
    const ratio = Math.min(1, Math.max(0, (xSvg - MARGIN.left) / PLOT_WIDTH))
    const index = Math.round(ratio * (points.length - 1))
    setActive(index)
  }

  const activePoint = active !== null ? points[active] : null
  const activeX = active !== null ? xAt(active) : 0
  const activeY = activePoint ? yAt(activePoint.total) : 0
  const totalPath = linePath(points, (point) => point.total, xAt, yAt)
  const interestPath = linePath(points, (point) => point.interest, xAt, yAt)
  const areaPath = `${totalPath} L ${xAt(points.length - 1).toFixed(2)} ${yAt(0).toFixed(2)} L ${xAt(0).toFixed(2)} ${yAt(0).toFixed(2)} Z`

  useLayoutEffect(() => {
    if (active === null || !activePoint) return
    const container = containerRef.current
    const tooltip = tooltipRef.current
    if (!container || !tooltip) return
    const containerWidth = container.clientWidth
    const containerHeight = container.clientHeight
    if (containerWidth === 0 || containerHeight === 0) {
      tooltip.style.left = '0px'
      tooltip.style.top = '0px'
      tooltip.style.visibility = 'visible'
      return
    }
    const tooltipWidth = tooltip.offsetWidth
    const tooltipHeight = tooltip.offsetHeight
    const gap = 12
    const edge = 8
    const xPx = (activeX / WIDTH) * containerWidth
    const yPx = (activeY / HEIGHT) * containerHeight
    let left = xPx + gap
    if (left + tooltipWidth > containerWidth - edge) {
      left = xPx - gap - tooltipWidth
    }
    left = Math.min(containerWidth - edge - tooltipWidth, Math.max(edge, left))
    let top = yPx - tooltipHeight / 2
    top = Math.min(containerHeight - edge - tooltipHeight, Math.max(edge, top))
    tooltip.style.left = `${left}px`
    tooltip.style.top = `${top}px`
    tooltip.style.visibility = 'visible'
  }, [active, activePoint, activeX, activeY])

  if (points.length === 0) return null

  return (
    <figure className="compound-chart">
      <div className="chart-container" ref={containerRef}>
        <svg
          className="chart-svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Evolution of total value and accrued interest"
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setActive(null)}
        >
          {yTicks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={WIDTH - MARGIN.right}
                y1={yAt(tick)}
                y2={yAt(tick)}
                className="chart-grid"
              />
              <text x={MARGIN.left - 8} y={yAt(tick) + 4} textAnchor="end" className="chart-axis-text">
                {formatCompactBRLPtBR(tick)}
              </text>
            </g>
          ))}

          {[...tickIndexes].sort((a, b) => a - b).map((index) => (
            <text key={index} x={xAt(index)} y={HEIGHT - 20} textAnchor="middle" className="chart-axis-text">
              {points[index].shortLabel}
            </text>
          ))}

          <text x={MARGIN.left + PLOT_WIDTH / 2} y={HEIGHT - 4} textAnchor="middle" className="chart-axis-label">
            {xAxisLabel}
          </text>

          <path d={areaPath} className="chart-area" />
          <path d={totalPath} className="chart-line chart-line-total" />
          <path d={interestPath} className="chart-line chart-line-interest" />

          {active !== null && activePoint && (
            <g pointerEvents="none">
              <line
                x1={activeX}
                x2={activeX}
                y1={MARGIN.top}
                y2={MARGIN.top + PLOT_HEIGHT}
                className="chart-crosshair"
              />
              <circle cx={activeX} cy={yAt(activePoint.total)} r={4} className="chart-dot chart-dot-total" />
              <circle cx={activeX} cy={yAt(activePoint.interest)} r={4} className="chart-dot chart-dot-interest" />
            </g>
          )}
        </svg>

        {active !== null && activePoint && (
          <div
            ref={tooltipRef}
            className="chart-tooltip"
            style={{ left: 0, top: 0, visibility: 'hidden' }}
          >
            <div className="chart-tooltip-title">{activePoint.label}</div>
            <div className="chart-tooltip-row">Total: {formatBRLPtBR(activePoint.total)}</div>
            <div className="chart-tooltip-row">Interest: {formatBRLPtBR(activePoint.interest)}</div>
          </div>
        )}
      </div>
      <figcaption className="legend">
        <span className="legend-item">
          <span className="swatch" style={{ background: 'var(--accent)' }} aria-hidden="true" />
          Total value
        </span>
        <span className="legend-item">
          <span className="swatch" style={{ background: 'var(--positive)' }} aria-hidden="true" />
          Accrued interest
        </span>
      </figcaption>
    </figure>
  )
}
