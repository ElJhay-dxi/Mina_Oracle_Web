import {
  Banknote,
  BookOpen,
  Boxes,
  ChevronRight,
  CircleAlert,
  HandCoins,
  Headset,
  PackageCheck,
  Receipt,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getActivity, getAttention, getForecast, getKpis, getTrend, loadSampleData } from '../api/reports'
import { useAuth } from '../auth/useAuth'
import { AreaChart } from '../components/charts/AreaChart'
import { BarChart } from '../components/charts/BarChart'
import { StatCard } from '../components/StatCard'
import { change, formatMoney, formatMoneyCompact, formatNumber, greeting, monthLabel, timeAgo } from '../lib/format'
import type { Activity, AttentionItem, CashFlowForecast, Dashboard, MonthlyTrend } from '../types/api'

const sourceIcons: Record<string, LucideIcon> = {
  Receivables: HandCoins,
  Payables: Receipt,
  Sales: PackageCheck,
  Inventory: Boxes,
  Payroll: Users,
  Assets: Truck,
  Projects: TrendingUp,
  Manual: BookOpen,
}

export function DashboardPage() {
  const { user, hasRole } = useAuth()
  const isFinance = hasRole(['Admin', 'Finance', 'Auditor'])

  const [kpis, setKpis] = useState<Dashboard | null>(null)
  const [trend, setTrend] = useState<MonthlyTrend[]>([])
  const [attention, setAttention] = useState<AttentionItem[]>([])
  const [activity, setActivity] = useState<Activity[]>([])
  const [forecast, setForecast] = useState<CashFlowForecast | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loadingSample, setLoadingSample] = useState(false)

  const load = useCallback(() => {
    setError(null)
    Promise.all([getKpis(), getTrend(6), getAttention(), getActivity(8)])
      .then(([k, t, a, act]) => {
        setKpis(k)
        setTrend(t)
        setAttention(a)
        setActivity(act)
      })
      .catch((err: Error) => setError(err.message))
    if (isFinance) {
      getForecast(6)
        .then(setForecast)
        .catch(() => setForecast(null))
    }
  }, [isFinance])

  useEffect(() => {
    load()
  }, [load])

  async function handleLoadSample() {
    setLoadingSample(true)
    try {
      await loadSampleData()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sample data.')
    } finally {
      setLoadingSample(false)
    }
  }

  if (error && !kpis) return <p className="error">{error}</p>
  if (!kpis) return <DashboardSkeleton />

  const thisMonth = trend[trend.length - 1]
  const lastMonth = trend[trend.length - 2]
  const compare = (pick: (t: MonthlyTrend) => number) =>
    thisMonth && lastMonth ? change(pick(thisMonth), pick(lastMonth)) : null
  const isEmpty = activity.length === 0
  const firstName = user?.fullName.split(' ')[0] ?? ''

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1>
            {greeting()}, {firstName}
          </h1>
          <p className="muted">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            {attention.length > 0 &&
              ` · ${attention.length} item${attention.length === 1 ? ' needs' : 's need'} your attention`}
          </p>
        </div>
        {isEmpty && hasRole(['Admin']) && (
          <button className="primary-button" onClick={handleLoadSample} disabled={loadingSample}>
            <Sparkles size={16} />
            {loadingSample ? 'Loading six months of activity…' : 'Load sample data'}
          </button>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      <section className="stat-grid">
        <StatCard
          label="Cash and bank"
          value={formatMoney(kpis.cashAndBank)}
          icon={<Wallet size={16} />}
          note="Across cash and bank accounts"
        />
        <StatCard
          label="Revenue this month"
          value={formatMoney(kpis.revenueThisMonth)}
          icon={<TrendingUp size={16} />}
          delta={compare((t) => t.revenue)}
          note="No sales yet this month"
        />
        <StatCard
          label="Net profit this month"
          value={formatMoney(kpis.netProfitThisMonth)}
          icon={<Banknote size={16} />}
          delta={compare((t) => t.netProfit)}
          note="Revenue less expenses"
        />
        <StatCard
          label="Customers owe us"
          value={formatMoney(kpis.receivablesOpen)}
          icon={<HandCoins size={16} />}
          note={kpis.receivablesOverdue > 0 ? `${formatMoney(kpis.receivablesOverdue)} overdue` : 'Nothing overdue'}
        />
      </section>

      <section className="grid-2-1">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Revenue and expenses</h2>
              <p className="muted small">Last six months</p>
            </div>
            <div className="legend">
              <span>
                <span className="legend-dot" style={{ background: 'var(--accent)' }} />
                Revenue
              </span>
              <span>
                <span className="legend-dot" style={{ background: 'var(--series-2)' }} />
                Expenses
              </span>
            </div>
          </div>
          <BarChart
            labels={trend.map((t) => monthLabel(t.month))}
            series={[
              { name: 'Revenue', color: 'var(--accent)' },
              { name: 'Expenses', color: 'var(--series-2)' },
            ]}
            values={[trend.map((t) => t.revenue), trend.map((t) => t.expenses)]}
            format={formatMoney}
            axisFormat={formatMoneyCompact}
          />
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Needs attention</h2>
              <p className="muted small">{attention.length === 0 ? 'All clear' : 'Most urgent first'}</p>
            </div>
          </div>
          {attention.length === 0 ? (
            <div className="empty-mini">
              <CircleAlert size={20} className="muted" />
              <span className="muted">Nothing is waiting on you right now.</span>
            </div>
          ) : (
            <ul className="attention-list">
              {attention.slice(0, 7).map((item, i) => (
                <li key={i}>
                  <Link to={item.link} className="attention-item">
                    <span className={`severity severity-${item.severity}`} />
                    <span className="attention-text">
                      <span className="truncate">{item.title}</span>
                      <span className="muted small truncate">{item.detail}</span>
                    </span>
                    {item.amount !== null && <span className="num small">{formatMoneyCompact(item.amount)}</span>}
                    <ChevronRight size={16} className="muted" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="grid-2-1">
        {isFinance && forecast ? (
          <div className="card">
            <div className="card-head">
              <div>
                <h2>Cash forecast</h2>
                <p className="muted small">Expected month-end cash, from open invoices, bills and payroll</p>
              </div>
              <Link to="/reports" className="link-button">
                Details
              </Link>
            </div>
            <AreaChart
              labels={forecast.months.map((m) => monthLabel(m.month))}
              values={forecast.months.map((m) => m.closingCash)}
              format={formatMoney}
              axisFormat={formatMoneyCompact}
            />
          </div>
        ) : (
          <div className="card">
            <div className="card-head">
              <h2>Operations</h2>
            </div>
            <OperationsGrid kpis={kpis} />
          </div>
        )}

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Recent activity</h2>
              <p className="muted small">Latest postings across all modules</p>
            </div>
          </div>
          {activity.length === 0 ? (
            <div className="empty-mini">
              <span className="muted">No activity yet.</span>
            </div>
          ) : (
            <ul className="activity-list">
              {activity.map((a) => {
                const Icon = sourceIcons[a.source] ?? BookOpen
                return (
                  <li key={a.journalEntryId}>
                    <span className="activity-icon">
                      <Icon size={15} strokeWidth={1.9} />
                    </span>
                    <span className="activity-text">
                      <span className="truncate">{a.description}</span>
                      <span className="muted small">
                        {a.reference} · {timeAgo(a.createdAt)}
                      </span>
                    </span>
                    <span className="num small">{formatMoneyCompact(a.amount)}</span>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>

      {isFinance && forecast && (
        <section className="card">
          <div className="card-head">
            <h2>Operations</h2>
          </div>
          <OperationsGrid kpis={kpis} />
        </section>
      )}
    </div>
  )
}

function OperationsGrid({ kpis }: { kpis: Dashboard }) {
  const items = [
    { label: 'Open sales orders', value: formatNumber(kpis.openSalesOrders), icon: PackageCheck, to: '/sales-orders' },
    { label: 'Open purchase orders', value: formatNumber(kpis.openPurchaseOrders), icon: ShoppingCart, to: '/purchase-orders' },
    { label: 'Inventory value', value: formatMoneyCompact(kpis.inventoryValue), icon: Boxes, to: '/inventory' },
    { label: 'Items low on stock', value: formatNumber(kpis.lowStockItems), icon: CircleAlert, to: '/inventory' },
    { label: 'Open service tickets', value: formatNumber(kpis.openTickets), icon: Headset, to: '/service' },
    { label: 'We owe suppliers', value: formatMoneyCompact(kpis.payablesOpen), icon: Receipt, to: '/payables' },
    { label: 'Employees', value: formatNumber(kpis.activeEmployees), icon: Users, to: '/hr' },
  ]
  return (
    <div className="ops-grid">
      {items.map((item) => (
        <Link key={item.label} to={item.to} className="ops-item">
          <item.icon size={17} strokeWidth={1.9} className="muted" />
          <span className="ops-value">{item.value}</span>
          <span className="muted small">{item.label}</span>
        </Link>
      ))}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="dashboard">
      <div className="skeleton" style={{ width: 280, height: 28, marginBottom: 24 }} />
      <section className="stat-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card skeleton" style={{ height: 112 }} />
        ))}
      </section>
      <section className="grid-2-1">
        <div className="card skeleton" style={{ height: 320 }} />
        <div className="card skeleton" style={{ height: 320 }} />
      </section>
    </div>
  )
}
