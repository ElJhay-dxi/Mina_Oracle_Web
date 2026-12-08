import { useId, useState } from 'react'
import { niceMax, useWidth } from './useWidth'

interface AreaChartProps {
  labels: string[]
  values: number[]
  color?: string
  height?: number
  format: (value: number) => string
  axisFormat?: (value: number) => string
}

// Smooth line with a soft fill; handles negative values (e.g. forecast cash going below zero)
export function AreaChart({ labels, values, color = '#0071e3', height = 220, format, axisFormat = format }: AreaChartProps) {
  const { ref, width } = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const gradientId = useId()

  const pad = { top: 14, right: 12, bottom: 26, left: 56 }
  const innerW = Math.max(0, width - pad.left - pad.right)
  const innerH = height - pad.top - pad.bottom

  const top = niceMax(Math.max(0, ...values))
  const bottom = Math.min(0, ...values) < 0 ? -niceMax(-Math.min(...values)) : 0
  const range = top - bottom || 1

  const x = (i: number) => pad.left + (values.length <= 1 ? innerW / 2 : (i / (values.length - 1)) * innerW)
  const y = (v: number) => pad.top + ((top - v) / range) * innerH

  const points = values.map((v, i) => [x(i), y(v)] as const)
  const line = points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${px},${py}`).join(' ')
  const area = points.length
    ? `${line} L${points[points.length - 1][0]},${y(Math.max(bottom, 0))} L${points[0][0]},${y(Math.max(bottom, 0))} Z`
    : ''
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => bottom + t * range)

  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img">
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.18} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>

          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className={t === 0 ? 'zero-line' : 'grid-line'} />
              <text x={pad.left - 8} y={y(t)} className="axis-label" textAnchor="end" dominantBaseline="middle">
                {axisFormat(t)}
              </text>
            </g>
          ))}

          <path d={area} fill={`url(#${gradientId})`} />
          <path d={line} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />

          {points.map(([px, py], i) => (
            <g key={labels[i]} onMouseEnter={() => setHover(i)}>
              <rect
                x={px - innerW / Math.max(1, values.length) / 2}
                y={pad.top}
                width={innerW / Math.max(1, values.length)}
                height={innerH}
                fill="transparent"
              />
              <circle cx={px} cy={py} r={hover === i ? 5 : 3} fill="#fff" stroke={values[i] < 0 ? '#d70015' : color} strokeWidth={2} />
              <text x={px} y={height - 8} className="axis-label" textAnchor="middle">
                {labels[i]}
              </text>
            </g>
          ))}
        </svg>
      )}

      {hover !== null && width > 0 && (
        <div className="chart-tooltip" style={{ left: Math.min(width - 150, Math.max(0, x(hover) - 75)) }}>
          <strong>{labels[hover]}</strong>
          <div className="tooltip-row">
            <span className="num">{format(values[hover])}</span>
          </div>
        </div>
      )}
    </div>
  )
}
