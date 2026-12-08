import { CircleCheck, CircleAlert, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { downloadFile } from '../api/client'
import { getAnomalies, getBalanceSheet, getForecast, getProfitAndLoss } from '../api/reports'
import { AreaChart } from '../components/charts/AreaChart'
import { formatDate, formatMoney, formatMoneyCompact, monthLabel } from '../lib/format'
import type { BalanceSheet, CashFlowForecast, InvoiceAnomaly, ProfitAndLoss, StatementLine } from '../types/api'

type Tab = 'pnl' | 'balance' | 'forecast' | 'anomalies'

const tabs: { id: Tab; label: string }[] = [
  { id: 'pnl', label: 'Profit and loss' },
  { id: 'balance', label: 'Balance sheet' },
  { id: 'forecast', label: 'Cash forecast' },
  { id: 'anomalies', label: 'Unusual bills' },
]

const iso = (d: Date) => d.toISOString().slice(0, 10)

export function ReportsPage() {
  const [tab, setTab] = useState<Tab>('pnl')

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p className="muted">Financial statements, the cash outlook and bills worth a second look</p>
        </div>
      </div>

      <div className="segmented" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={t.id === tab} className={t.id === tab ? 'segment active' : 'segment'} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'pnl' && <ProfitAndLossView />}
      {tab === 'balance' && <BalanceSheetView />}
      {tab === 'forecast' && <ForecastView />}
      {tab === 'anomalies' && <AnomaliesView />}
    </>
  )
}

function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setData(null)
    setError(null)
    load()
      .then(setData)
      .catch((err: Error) => setError(err.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return { data, error }
}

function Statement({ title, lines, total, totalLabel }: { title: string; lines: StatementLine[]; total: number; totalLabel: string }) {
  return (
    <div className="statement-block">
      <h3>{title}</h3>
      {lines.length === 0 && <p className="muted small">Nothing posted.</p>}
      {lines.map((l) => (
        <div key={l.accountId} className="statement-row">
          <span>
            <span className="muted small code">{l.code}</span> {l.name}
          </span>
          <span className="num">{formatMoney(l.amount)}</span>
        </div>
      ))}
      <div className="statement-row total">
        <span>{totalLabel}</span>
        <span className="num">{formatMoney(total)}</span>
      </div>
    </div>
  )
}

function ProfitAndLossView() {
  const today = new Date()
  const [range, setRange] = useState<'month' | 'quarter' | 'year'>('year')
  const from =
    range === 'month'
      ? new Date(today.getFullYear(), today.getMonth(), 1)
      : range === 'quarter'
        ? new Date(today.getFullYear(), today.getMonth() - 2, 1)
        : new Date(today.getFullYear(), 0, 1)
  const { data, error } = useLoad<ProfitAndLoss>(() => getProfitAndLoss(iso(from), iso(today)), [range])

  return (
    <div className="card report-card">
      <div className="card-head">
        <div>
          <h2>Profit and loss</h2>
          {data && <p className="muted small">{formatDate(data.from)} to {formatDate(data.to)}</p>}
        </div>
        <select value={range} onChange={(e) => setRange(e.target.value as typeof range)}>
          <option value="month">This month</option>
          <option value="quarter">Last three months</option>
          <option value="year">Year to date</option>
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="skeleton" style={{ height: 240 }} />}
      {data && (
        <>
          <Statement title="Revenue" lines={data.revenue} total={data.totalRevenue} totalLabel="Total revenue" />
          <Statement title="Expenses" lines={data.expenses} total={data.totalExpenses} totalLabel="Total expenses" />
          <div className={data.netProfit >= 0 ? 'statement-result good' : 'statement-result bad'}>
            <span>{data.netProfit >= 0 ? 'Net profit' : 'Net loss'}</span>
            <strong className="num">{formatMoney(data.netProfit)}</strong>
          </div>
        </>
      )}
    </div>
  )
}

function BalanceSheetView() {
  const { data, error } = useLoad<BalanceSheet>(getBalanceSheet, [])

  return (
    <div className="card report-card">
      <div className="card-head">
        <div>
          <h2>Balance sheet</h2>
          {data && <p className="muted small">As of {formatDate(data.asOf)}</p>}
        </div>
        {data && (
          <span className={data.isBalanced ? 'balanced good' : 'balanced bad'}>
            {data.isBalanced ? <CircleCheck size={16} /> : <CircleAlert size={16} />}
            {data.isBalanced ? 'Balanced' : 'Does not balance'}
          </span>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="skeleton" style={{ height: 240 }} />}
      {data && (
        <div className="two-col">
          <Statement title="Assets" lines={data.assets} total={data.totalAssets} totalLabel="Total assets" />
          <div>
            <Statement title="Liabilities" lines={data.liabilities} total={data.totalLiabilities} totalLabel="Total liabilities" />
            <Statement
              title="Equity"
              lines={[...data.equity, { accountId: -1, code: '', name: 'Earnings to date', amount: data.earningsToDate }]}
              total={data.totalEquity}
              totalLabel="Total equity"
            />
            <div className="statement-row total grand">
              <span>Liabilities and equity</span>
              <span className="num">{formatMoney(data.totalLiabilitiesAndEquity)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function ForecastView() {
  const { data, error } = useLoad<CashFlowForecast>(() => getForecast(6), [])

  return (
    <div className="card report-card">
      <div className="card-head">
        <div>
          <h2>Cash forecast</h2>
          <p className="muted small">
            <Sparkles size={13} /> Built from open invoices, bills, payroll and recent cash patterns
          </p>
        </div>
        {data && (
          <div className="head-figure">
            <span className="muted small">Cash today</span>
            <strong>{formatMoney(data.openingCash)}</strong>
          </div>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="skeleton" style={{ height: 240 }} />}
      {data && (
        <>
          <AreaChart
            labels={data.months.map((m) => monthLabel(m.month))}
            values={data.months.map((m) => m.closingCash)}
            format={formatMoney}
            axisFormat={formatMoneyCompact}
          />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th className="num">Customers pay</th>
                  <th className="num">We pay suppliers</th>
                  <th className="num">Payroll</th>
                  <th className="num">Other</th>
                  <th className="num">Month-end cash</th>
                </tr>
              </thead>
              <tbody>
                {data.months.map((m) => (
                  <tr key={m.month}>
                    <td className="cell-strong">{monthLabel(m.month)} {m.month.slice(0, 4)}</td>
                    <td className="num text-good">{formatMoney(m.expectedReceipts)}</td>
                    <td className="num">{formatMoney(-m.expectedPayments)}</td>
                    <td className="num">{formatMoney(-m.payroll)}</td>
                    <td className="num">{formatMoney(m.otherNetFlow)}</td>
                    <td className={m.closingCash < 0 ? 'num text-bad cell-strong' : 'num cell-strong'}>{formatMoney(m.closingCash)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="assumptions">
            {data.assumptions.map((a) => (
              <li key={a} className="muted small">{a}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function AnomaliesView() {
  const { data, error } = useLoad<InvoiceAnomaly[]>(getAnomalies, [])

  return (
    <div className="card report-card">
      <div className="card-head">
        <div>
          <h2>Unusual bills</h2>
          <p className="muted small">
            <Sparkles size={13} /> Each supplier bill compared with that supplier's other bills
          </p>
        </div>
        <button className="secondary-button" onClick={() => downloadFile('/integration/export/supplier-invoices', 'supplier-invoices.csv')}>
          Export all bills
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="skeleton" style={{ height: 160 }} />}
      {data && data.length === 0 && (
        <div className="empty-mini">
          <CircleCheck size={20} className="text-good" />
          <span className="muted">No unusual bills found. Suppliers need at least four bills before they can be compared.</span>
        </div>
      )}
      {data && data.length > 0 && (
        <ul className="anomaly-list">
          {data.map((a) => (
            <li key={a.invoiceId}>
              <span className="severity severity-high" />
              <span className="attention-text">
                <span>
                  <strong>{a.supplierName}</strong> · {a.reference} on {formatDate(a.invoiceDate)}
                </span>
                <span className="muted small">{a.reason}</span>
              </span>
              <span className="anomaly-figures">
                <strong className="num">{formatMoney(a.amount)}</strong>
                <span className="muted small">usually {formatMoney(a.typicalAmount)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
