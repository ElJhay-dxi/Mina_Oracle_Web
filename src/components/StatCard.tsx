import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'

interface StatCardProps {
  label: string
  value: string
  delta?: number | null          // % change vs last month
  goodWhenUp?: boolean
  note?: ReactNode
  icon?: ReactNode
}

export function StatCard({ label, value, delta, goodWhenUp = true, note, icon }: StatCardProps) {
  const hasDelta = delta !== undefined && delta !== null && Number.isFinite(delta)
  const up = hasDelta && delta! >= 0
  const good = hasDelta && (up === goodWhenUp)

  return (
    <div className="card stat-card">
      <div className="stat-top">
        <span className="muted">{label}</span>
        {icon && <span className="stat-icon">{icon}</span>}
      </div>
      <strong className="stat-value">{value}</strong>
      <div className="stat-foot">
        {hasDelta && (
          <span className={good ? 'delta good' : 'delta bad'}>
            {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(delta!).toFixed(1)}%
          </span>
        )}
        {hasDelta && <span className="muted small">vs last month</span>}
        {!hasDelta && note && <span className="muted small">{note}</span>}
      </div>
    </div>
  )
}
