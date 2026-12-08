import { useState } from 'react'
import { niceMax, useWidth } from './useWidth'

export interface BarSeries {
  name: string
  color: string
}

interface BarChartProps {
  labels: string[]
  series: BarSeries[]
  values: number[][]            // values[seriesIndex][labelIndex]
  height?: number
  format: (value: number) => string
  axisFormat?: (value: number) => string
}

export function BarChart({ labels, series, values, height = 240, format, axisFormat = format }: BarChartProps) {
  const { ref, width } = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const pad = { top: 12, right: 8, bottom: 26, left: 56 }
  const innerW = Math.max(0, width - pad.left - pad.right)
  const innerH = height - pad.top - pad.bottom
  const max = niceMax(Math.max(0, ...values.flat()))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)

  const groupW = labels.length ? innerW / labels.length : 0
  const barW = Math.min(22, (groupW * 0.6) / Math.max(1, series.length))
  const y = (v: number) => pad.top + innerH - (Math.max(0, v) / max) * innerH

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img">
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="grid-line" />
              <text x={pad.left - 8} y={y(t)} className="axis-label" textAnchor="end" dominantBaseline="middle">
                {axisFormat(t)}
              </text>
            </g>
          ))}

          {labels.map((label, i) => {
            const gx = pad.left + i * groupW
            const start = gx + (groupW - barW * series.length - 4 * (series.length - 1)) / 2
            return (
              <g key={label} onMouseEnter={() => setHover(i)}>
                <rect x={gx} y={pad.top} width={groupW} height={innerH} className={hover === i ? 'hover-band' : 'hit-band'} />
                {series.map((s, si) => {
                  const v = values[si]?.[i] ?? 0
                  const top = y(v)
                  return (
                    <rect
                      key={s.name}
                      x={start + si * (barW + 4)}
                      y={top}
                      width={barW}
                      height={Math.max(0, pad.top + innerH - top)}
                      rx={4}
                      style={{ fill: s.color }}
                      opacity={hover === null || hover === i ? 1 : 0.45}
                    />
                  )
                })}
                <text x={gx + groupW / 2} y={height - 8} className="axis-label" textAnchor="middle">
                  {label}
                </text>
              </g>
            )
          })}
        </svg>
      )}

      {hover !== null && width > 0 && (
        <div
          className="chart-tooltip"
          style={{ left: Math.min(width - 170, Math.max(0, pad.left + hover * groupW + groupW / 2 - 85)) }}
        >
          <strong>{labels[hover]}</strong>
          {series.map((s, si) => (
            <div key={s.name} className="tooltip-row">
              <span className="legend-dot" style={{ background: s.color }} />
              <span>{s.name}</span>
              <span className="num">{format(values[si]?.[hover] ?? 0)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
