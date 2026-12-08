import { Download, RefreshCw, Search } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, downloadFile } from '../api/client'
import { DataTable, type Column } from './DataTable'

export interface Summary {
  label: string
  value: string
  tone?: 'default' | 'good' | 'bad'
}

export interface TabConfig<T = any> {
  id: string
  label: string
  endpoint: string
  select?: (data: any) => T[]              // when the API wraps the list (e.g. paged results)
  columns: Column<T>[]
  rowKey: (row: T, index: number) => string | number
  summary?: (rows: T[]) => Summary[]
  exportDataset?: string                   // CSV export name, for finance users
  empty?: string
}

export interface ModuleConfig {
  title: string
  subtitle: string
  tabs: TabConfig[]
  extra?: ReactNode
}

export function ModulePage({ config }: { config: ModuleConfig }) {
  const [tabId, setTabId] = useState(config.tabs[0].id)
  const tab = config.tabs.find((t) => t.id === tabId) ?? config.tabs[0]

  const [rows, setRows] = useState<unknown[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [reload, setReload] = useState(0)

  // Reset when moving between modules
  useEffect(() => {
    setTabId(config.tabs[0].id)
    setQuery('')
  }, [config])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    api<unknown>(tab.endpoint)
      .then((data) => {
        if (!cancelled) setRows(tab.select ? tab.select(data) : (data as unknown[]))
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(err.message)
          setRows([])
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [tab, reload])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((row) =>
      tab.columns.some((c) => String(c.value(row) ?? '').toLowerCase().includes(q)),
    )
  }, [rows, query, tab])

  const summary = tab.summary && !loading ? tab.summary(filtered) : null

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{config.title}</h1>
          <p className="muted">{config.subtitle}</p>
        </div>
        {config.extra}
      </div>

      {config.tabs.length > 1 && (
        <div className="segmented" role="tablist">
          {config.tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === tab.id}
              className={t.id === tab.id ? 'segment active' : 'segment'}
              onClick={() => {
                setTabId(t.id)
                setQuery('')
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {summary && summary.length > 0 && (
        <div className="summary-strip">
          {summary.map((s) => (
            <div key={s.label} className="summary-item">
              <span className="muted small">{s.label}</span>
              <strong className={s.tone === 'bad' ? 'text-bad' : s.tone === 'good' ? 'text-good' : undefined}>{s.value}</strong>
            </div>
          ))}
        </div>
      )}

      <div className="card table-card">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={15} className="muted" />
            <input placeholder={`Search ${tab.label.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="toolbar-right">
            <span className="muted small">
              {loading ? 'Loading…' : `${filtered.length} ${filtered.length === 1 ? 'row' : 'rows'}`}
            </span>
            {tab.exportDataset && (
              <button
                className="icon-button"
                title="Export to CSV"
                aria-label="Export to CSV"
                onClick={() => downloadFile(`/integration/export/${tab.exportDataset}`, `${tab.exportDataset}.csv`).catch((e: Error) => setError(e.message))}
              >
                <Download size={16} />
              </button>
            )}
            <button className="icon-button" title="Refresh" aria-label="Refresh" onClick={() => setReload((r) => r + 1)}>
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {error && <p className="error table-error">{error}</p>}

        <DataTable rows={filtered} columns={tab.columns} rowKey={tab.rowKey} loading={loading} empty={tab.empty} />
      </div>
    </>
  )
}
