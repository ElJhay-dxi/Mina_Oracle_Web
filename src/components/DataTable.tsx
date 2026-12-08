import { ArrowDown, ArrowUp } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'

export interface Column<T> {
  key: string
  header: string
  value: (row: T) => string | number | boolean | null | undefined   // used for sorting and search
  render?: (row: T) => ReactNode
  align?: 'left' | 'right'
  width?: number | string
}

interface DataTableProps<T> {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T, index: number) => string | number
  loading?: boolean
  empty?: string
}

export function DataTable<T>({ rows, columns, rowKey, loading, empty = 'Nothing here yet.' }: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null)

  const sorted = useMemo(() => {
    if (!sort) return rows
    const column = columns.find((c) => c.key === sort.key)
    if (!column) return rows
    return [...rows].sort((a, b) => {
      const va = column.value(a)
      const vb = column.value(b)
      if (va === vb) return 0
      if (va === null || va === undefined) return 1
      if (vb === null || vb === undefined) return -1
      return (va > vb ? 1 : -1) * sort.dir
    })
  }, [rows, columns, sort])

  const toggle = (key: string) =>
    setSort((s) => (s?.key === key ? (s.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 }))

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className={c.align === 'right' ? 'num sortable' : 'sortable'}
                style={{ width: c.width }}
                onClick={() => toggle(c.key)}
              >
                <span className="th-inner">
                  {c.header}
                  {sort?.key === c.key && (sort.dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            [0, 1, 2, 3, 4, 5].map((i) => (
              <tr key={`s${i}`} className="skeleton-row">
                {columns.map((c) => (
                  <td key={c.key}>
                    <span className="skeleton" style={{ width: `${50 + ((i * 17 + c.key.length * 7) % 40)}%` }} />
                  </td>
                ))}
              </tr>
            ))}

          {!loading &&
            sorted.map((row, i) => (
              <tr key={rowKey(row, i)}>
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? 'num' : undefined}>
                    {c.render ? c.render(row) : String(c.value(row) ?? '')}
                  </td>
                ))}
              </tr>
            ))}

          {!loading && sorted.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="empty-row">
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
