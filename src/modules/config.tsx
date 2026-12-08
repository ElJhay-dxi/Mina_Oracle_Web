import { Download } from 'lucide-react'
import { downloadFile } from '../api/client'
import type { Column } from '../components/DataTable'
import type { ModuleConfig, Summary } from '../components/ModulePage'
import { StatusText } from '../components/StatusText'
import { formatDate, formatDateTime, formatMoney, formatMoneyCompact, formatNumber, formatPercent } from '../lib/format'

// Rows come straight from the API as JSON
type Row = Record<string, any>

// ---------- Column helpers ----------

const text = (key: string, header: string, opts: Partial<Column<Row>> = {}): Column<Row> => ({
  key,
  header,
  value: (r) => r[key],
  ...opts,
})

const strong = (key: string, header: string): Column<Row> => ({
  key,
  header,
  value: (r) => r[key],
  render: (r) => <span className="cell-strong">{r[key]}</span>,
})

const twoLine = (key: string, header: string, sub: (r: Row) => string | null | undefined): Column<Row> => ({
  key,
  header,
  value: (r) => r[key],
  render: (r) => (
    <span className="cell-stack">
      <span className="cell-strong">{r[key]}</span>
      {sub(r) && <span className="muted small">{sub(r)}</span>}
    </span>
  ),
})

const money = (key: string, header: string): Column<Row> => ({
  key,
  header,
  value: (r) => r[key],
  render: (r) => (r[key] === null || r[key] === undefined ? <span className="muted">No limit</span> : formatMoney(r[key])),
  align: 'right',
})

const num = (key: string, header: string, suffix?: (r: Row) => string): Column<Row> => ({
  key,
  header,
  value: (r) => r[key],
  render: (r) => `${formatNumber(r[key])}${suffix ? ` ${suffix(r)}` : ''}`,
  align: 'right',
})

const date = (key: string, header: string): Column<Row> => ({
  key,
  header,
  value: (r) => r[key],
  render: (r) => formatDate(r[key]),
})

const status = (key: string, header = 'Status', pick?: (r: Row) => string): Column<Row> => ({
  key,
  header,
  value: (r) => (pick ? pick(r) : r[key]),
  render: (r) => <StatusText status={pick ? pick(r) : r[key]} />,
})

// Open invoices past their due date show as Overdue
const invoiceStatus = status('status', 'Status', (r) => (r.isOverdue ? 'Overdue' : r.status))

const progress = (key: string, header: string): Column<Row> => ({
  key,
  header,
  value: (r) => r[key],
  render: (r) => {
    const pct = Number(r[key]) || 0
    return (
      <span className="progress-cell">
        <span className="progress">
          <span className={pct > 100 ? 'progress-fill over' : 'progress-fill'} style={{ width: `${Math.min(pct, 100)}%` }} />
        </span>
        <span className={pct > 100 ? 'text-bad small' : 'muted small'}>{formatPercent(pct)}</span>
      </span>
    )
  },
})

// ---------- Summary helpers ----------

const sum = (rows: Row[], key: string) => rows.reduce((total, r) => total + (Number(r[key]) || 0), 0)
const count = (rows: Row[], test: (r: Row) => boolean) => rows.filter(test).length
const s = (label: string, value: string, tone?: Summary['tone']): Summary => ({ label, value, tone })

const invoiceSummary = (rows: Row[]) => [
  s('Invoices', formatNumber(rows.length)),
  s('Total billed', formatMoneyCompact(sum(rows, 'amount'))),
  s('Outstanding', formatMoneyCompact(sum(rows.filter((r) => r.status !== 'Void'), 'balance'))),
  s('Overdue', formatMoneyCompact(sum(rows.filter((r) => r.isOverdue), 'balance')), count(rows, (r) => r.isOverdue) ? 'bad' : 'good'),
]

const agingColumns = (nameKey: string, nameHeader: string): Column<Row>[] => [
  strong(nameKey, nameHeader),
  money('current', 'Not yet due'),
  money('days1To30', '1 to 30 days'),
  money('days31To60', '31 to 60 days'),
  money('days61To90', '61 to 90 days'),
  money('over90', 'Over 90 days'),
  money('total', 'Total'),
]

const agingSummary = (rows: Row[]) => [
  s('Total outstanding', formatMoneyCompact(sum(rows, 'total'))),
  s('Not yet due', formatMoneyCompact(sum(rows, 'current'))),
  s('Overdue', formatMoneyCompact(sum(rows, 'total') - sum(rows, 'current')), sum(rows, 'total') - sum(rows, 'current') > 0 ? 'bad' : 'good'),
  s('Over 90 days', formatMoneyCompact(sum(rows, 'over90')), sum(rows, 'over90') > 0 ? 'bad' : undefined),
]

const byId = (r: Row) => r.id

// ---------- Modules ----------

const year = new Date().getFullYear()

export const modules: Record<string, ModuleConfig> = {
  '/ledger': {
    title: 'General ledger',
    subtitle: 'Every posting from every module, with the chart of accounts and trial balance',
    tabs: [
      {
        id: 'journal',
        label: 'Journal',
        endpoint: '/ledger/journal-entries',
        rowKey: byId,
        exportDataset: 'journal',
        columns: [
          date('date', 'Date'),
          strong('reference', 'Reference'),
          text('description', 'Description', { render: (r) => <span className="truncate cell-wide">{r.description}</span> }),
          text('source', 'Source'),
          money('totalDebit', 'Amount'),
        ],
        summary: (rows) => [s('Entries', formatNumber(rows.length)), s('Total posted', formatMoneyCompact(sum(rows, 'totalDebit')))],
      },
      {
        id: 'trial',
        label: 'Trial balance',
        endpoint: '/ledger/trial-balance',
        rowKey: (r) => r.accountCode,
        columns: [strong('accountCode', 'Code'), text('accountName', 'Account'), text('type', 'Type'), money('debit', 'Debit'), money('credit', 'Credit')],
        summary: (rows) => {
          const dr = sum(rows, 'debit')
          const cr = sum(rows, 'credit')
          return [
            s('Total debits', formatMoney(dr)),
            s('Total credits', formatMoney(cr)),
            s('Difference', formatMoney(dr - cr), Math.abs(dr - cr) < 0.005 ? 'good' : 'bad'),
          ]
        },
      },
      {
        id: 'accounts',
        label: 'Chart of accounts',
        endpoint: '/ledger/accounts',
        rowKey: byId,
        exportDataset: 'accounts',
        columns: [strong('code', 'Code'), text('name', 'Account'), text('type', 'Type'), status('isActive', 'Status', (r) => (r.isActive ? 'Active' : 'Inactive'))],
      },
    ],
  },

  '/receivables': {
    title: 'Receivables',
    subtitle: 'Customer invoices, what is owed, and how late it is',
    tabs: [
      {
        id: 'invoices',
        label: 'Invoices',
        endpoint: '/receivables/invoices',
        rowKey: byId,
        exportDataset: 'customer-invoices',
        columns: [
          strong('reference', 'Invoice'),
          text('customerName', 'Customer'),
          date('invoiceDate', 'Date'),
          date('dueDate', 'Due'),
          money('amount', 'Amount'),
          money('balance', 'Balance'),
          invoiceStatus,
        ],
        summary: invoiceSummary,
      },
      {
        id: 'customers',
        label: 'Customers',
        endpoint: '/receivables/customers',
        rowKey: byId,
        exportDataset: 'customers',
        columns: [
          twoLine('name', 'Customer', (r) => r.email ?? r.phone),
          text('paymentTermsDays', 'Terms', { render: (r) => `${r.paymentTermsDays} days` }),
          money('creditLimit', 'Credit limit'),
          money('openBalance', 'Owing'),
          {
            key: 'used',
            header: 'Credit used',
            value: (r) => (r.creditLimit ? (r.openBalance / r.creditLimit) * 100 : 0),
            render: (r) =>
              r.creditLimit ? progress('pct', '').render!({ pct: (r.openBalance / r.creditLimit) * 100 }) : <span className="muted">No limit</span>,
          },
        ],
        summary: (rows) => [s('Customers', formatNumber(rows.length)), s('Total owing', formatMoneyCompact(sum(rows, 'openBalance')))],
      },
      { id: 'aging', label: 'Aging', endpoint: '/receivables/aging', rowKey: (r) => r.customerId, columns: agingColumns('customerName', 'Customer'), summary: agingSummary },
    ],
  },

  '/payables': {
    title: 'Payables',
    subtitle: 'Supplier bills, payments due and who we owe',
    tabs: [
      {
        id: 'bills',
        label: 'Bills',
        endpoint: '/payables/invoices',
        rowKey: byId,
        exportDataset: 'supplier-invoices',
        columns: [
          strong('reference', 'Bill'),
          twoLine('supplierName', 'Supplier', (r) => `Their ref ${r.invoiceNumber}`),
          text('expenseAccountName', 'Charged to'),
          date('invoiceDate', 'Date'),
          date('dueDate', 'Due'),
          money('amount', 'Amount'),
          money('balance', 'Balance'),
          invoiceStatus,
        ],
        summary: invoiceSummary,
      },
      {
        id: 'suppliers',
        label: 'Suppliers',
        endpoint: '/payables/suppliers',
        rowKey: byId,
        exportDataset: 'suppliers',
        columns: [
          twoLine('name', 'Supplier', (r) => r.email ?? r.phone),
          text('paymentTermsDays', 'Terms', { render: (r) => `${r.paymentTermsDays} days` }),
          money('openBalance', 'We owe'),
          status('isActive', 'Status', (r) => (r.isActive ? 'Active' : 'Inactive')),
        ],
        summary: (rows) => [s('Suppliers', formatNumber(rows.length)), s('Total owed', formatMoneyCompact(sum(rows, 'openBalance')))],
      },
      { id: 'aging', label: 'Aging', endpoint: '/payables/aging', rowKey: (r) => r.supplierId, columns: agingColumns('supplierName', 'Supplier'), summary: agingSummary },
    ],
  },

  '/budget': {
    title: 'Budget',
    subtitle: `Budget against actual results for ${year}`,
    tabs: [
      {
        id: 'year',
        label: 'Full year',
        endpoint: `/budget/${year}/vs-actual`,
        rowKey: (r) => r.accountId,
        columns: budgetColumns(),
        summary: budgetSummary,
        empty: 'No budget or postings for this year yet.',
      },
      {
        id: 'month',
        label: 'This month',
        endpoint: `/budget/${year}/vs-actual?month=${new Date().getMonth() + 1}`,
        rowKey: (r) => r.accountId,
        columns: budgetColumns(),
        summary: budgetSummary,
        empty: 'No budget or postings for this month yet.',
      },
    ],
  },

  '/assets': {
    title: 'Fixed assets',
    subtitle: 'Asset register, book values and monthly depreciation',
    tabs: [
      {
        id: 'register',
        label: 'Register',
        endpoint: '/assets',
        rowKey: byId,
        exportDataset: 'assets',
        columns: [
          strong('tag', 'Tag'),
          twoLine('name', 'Asset', (r) => r.category),
          date('purchaseDate', 'Bought'),
          money('cost', 'Cost'),
          money('accumulatedDepreciation', 'Depreciated'),
          money('netBookValue', 'Book value'),
          status('status'),
        ],
        summary: (rows) => [
          s('Assets', formatNumber(rows.length)),
          s('Cost', formatMoneyCompact(sum(rows, 'cost'))),
          s('Book value', formatMoneyCompact(sum(rows, 'netBookValue'))),
          s('Monthly depreciation', formatMoneyCompact(sum(rows.filter((r) => r.status === 'Active'), 'monthlyDepreciation'))),
        ],
      },
      {
        id: 'runs',
        label: 'Depreciation runs',
        endpoint: '/assets/depreciation',
        rowKey: byId,
        columns: [strong('period', 'Month'), num('assetCount', 'Assets'), money('totalAmount', 'Depreciation'), text('journalReference', 'Journal')],
      },
    ],
  },

  '/sales-orders': {
    title: 'Sales orders',
    subtitle: 'Orders from customers, from draft to shipped and invoiced',
    tabs: [
      {
        id: 'orders',
        label: 'All orders',
        endpoint: '/sales-orders',
        rowKey: byId,
        exportDataset: 'sales-orders',
        columns: orderColumns('customerName', 'Customer', 'shippedDate', 'Shipped', 'customerInvoiceReference'),
        summary: orderSummary(['Draft', 'Confirmed'], 'Shipped'),
      },
      {
        id: 'open',
        label: 'Open',
        endpoint: '/sales-orders?status=Confirmed',
        rowKey: byId,
        columns: orderColumns('customerName', 'Customer', 'shippedDate', 'Shipped', 'customerInvoiceReference'),
        empty: 'No confirmed orders waiting to ship.',
      },
    ],
  },

  '/purchase-orders': {
    title: 'Purchase orders',
    subtitle: 'Orders to suppliers, from approval to goods received',
    tabs: [
      {
        id: 'orders',
        label: 'All orders',
        endpoint: '/purchase-orders',
        rowKey: byId,
        exportDataset: 'purchase-orders',
        columns: orderColumns('supplierName', 'Supplier', 'receivedDate', 'Received', 'supplierInvoiceReference'),
        summary: orderSummary(['Draft', 'Approved'], 'Received'),
      },
      {
        id: 'awaiting',
        label: 'Awaiting delivery',
        endpoint: '/purchase-orders?status=Approved',
        rowKey: byId,
        columns: orderColumns('supplierName', 'Supplier', 'expectedDate', 'Expected', 'supplierInvoiceReference'),
        empty: 'Nothing is waiting for delivery.',
      },
    ],
  },

  '/inventory': {
    title: 'Inventory',
    subtitle: 'Items, stock on hand by warehouse, and every movement',
    tabs: [
      {
        id: 'items',
        label: 'Items',
        endpoint: '/inventory/items',
        rowKey: byId,
        exportDataset: 'items',
        columns: [
          twoLine('name', 'Item', (r) => `${r.sku}${r.category ? ` · ${r.category}` : ''}`),
          num('quantityOnHand', 'On hand', (r) => r.unit),
          num('reorderLevel', 'Reorder at'),
          money('averageCost', 'Avg cost'),
          money('salesPrice', 'Price'),
          money('stockValue', 'Stock value'),
          status('stock', 'Stock', (r) => (!r.isActive ? 'Inactive' : r.isLowStock ? 'LowStock' : 'InStock')),
        ],
        summary: (rows) => [
          s('Items', formatNumber(rows.length)),
          s('Stock value', formatMoneyCompact(sum(rows, 'stockValue'))),
          s('Low on stock', formatNumber(count(rows, (r) => r.isLowStock)), count(rows, (r) => r.isLowStock) ? 'bad' : 'good'),
        ],
      },
      {
        id: 'stock',
        label: 'By warehouse',
        endpoint: '/inventory/stock',
        rowKey: (r) => `${r.itemId}-${r.warehouseId}`,
        exportDataset: 'stock',
        columns: [strong('sku', 'SKU'), text('itemName', 'Item'), text('warehouseCode', 'Warehouse'), num('quantity', 'Quantity'), money('averageCost', 'Avg cost'), money('value', 'Value')],
        summary: (rows) => [s('Stock value', formatMoneyCompact(sum(rows, 'value')))],
      },
      {
        id: 'movements',
        label: 'Movements',
        endpoint: '/inventory/movements',
        rowKey: byId,
        columns: [
          date('date', 'Date'),
          strong('reference', 'Ref'),
          twoLine('itemName', 'Item', (r) => r.sku),
          text('type', 'Movement', {
            render: (r) => (
              <span className={/In$|Receipt/.test(r.type) ? 'text-good' : 'text-bad'}>
                {String(r.type).replace(/([a-z])([A-Z])/g, '$1 $2')}
              </span>
            ),
          }),
          text('warehouseCode', 'Warehouse'),
          num('quantity', 'Qty'),
          money('unitCost', 'Unit cost'),
          text('sourceDocument', 'Document'),
        ],
      },
      {
        id: 'warehouses',
        label: 'Warehouses',
        endpoint: '/inventory/warehouses',
        rowKey: byId,
        columns: [strong('code', 'Code'), text('name', 'Name'), text('location', 'Location'), status('isActive', 'Status', (r) => (r.isActive ? 'Active' : 'Inactive'))],
      },
    ],
  },

  '/quality': {
    title: 'Quality',
    subtitle: 'Inspections on goods received',
    tabs: [
      {
        id: 'inspections',
        label: 'Inspections',
        endpoint: '/quality/inspections',
        rowKey: byId,
        columns: [
          strong('reference', 'Ref'),
          date('inspectionDate', 'Date'),
          twoLine('itemName', 'Item', (r) => r.sku),
          text('purchaseOrderNumber', 'Purchase order'),
          num('sampleSize', 'Sample'),
          progress('passRate', 'Pass rate'),
          status('result', 'Result'),
          text('inspector', 'Inspector'),
        ],
        summary: (rows) => [
          s('Inspections', formatNumber(rows.length)),
          s('Failed', formatNumber(count(rows, (r) => r.result === 'Fail')), count(rows, (r) => r.result === 'Fail') ? 'bad' : 'good'),
          s('Average pass rate', rows.length ? formatPercent(sum(rows, 'passRate') / rows.length) : '–'),
        ],
      },
    ],
  },

  '/service': {
    title: 'Service desk',
    subtitle: 'Customer issues and how quickly they are resolved',
    tabs: [
      { id: 'open', label: 'Open', endpoint: '/service-tickets?status=Open', rowKey: byId, columns: ticketColumns(), empty: 'No open tickets.' },
      { id: 'progress', label: 'In progress', endpoint: '/service-tickets?status=InProgress', rowKey: byId, columns: ticketColumns(), empty: 'Nothing in progress.' },
      {
        id: 'all',
        label: 'All tickets',
        endpoint: '/service-tickets',
        rowKey: byId,
        columns: ticketColumns(),
        summary: (rows) => {
          const resolved = rows.filter((r) => r.hoursToResolve !== null)
          return [
            s('Tickets', formatNumber(rows.length)),
            s('Open', formatNumber(count(rows, (r) => r.status === 'Open' || r.status === 'InProgress'))),
            s('Average time to resolve', resolved.length ? `${formatNumber(sum(resolved, 'hoursToResolve') / resolved.length)} h` : '–'),
          ]
        },
      },
    ],
  },

  '/hr': {
    title: 'People and payroll',
    subtitle: 'Employees and monthly payroll runs',
    tabs: [
      {
        id: 'employees',
        label: 'Employees',
        endpoint: '/hr/employees',
        rowKey: byId,
        exportDataset: 'employees',
        columns: [
          twoLine('fullName', 'Name', (r) => r.employeeNo),
          twoLine('jobTitle', 'Role', (r) => r.department),
          date('hireDate', 'Joined'),
          money('monthlySalary', 'Monthly salary'),
          status('status'),
        ],
        summary: (rows) => [
          s('Employees', formatNumber(count(rows, (r) => r.status !== 'Terminated'))),
          s('Monthly payroll', formatMoneyCompact(sum(rows.filter((r) => r.status !== 'Terminated'), 'monthlySalary'))),
          s('Departments', formatNumber(new Set(rows.map((r) => r.department)).size)),
        ],
      },
      {
        id: 'payroll',
        label: 'Payroll runs',
        endpoint: '/hr/payroll',
        rowKey: byId,
        columns: [
          strong('period', 'Month'),
          num('employeeCount', 'Staff'),
          money('totalGross', 'Gross'),
          money('totalPension', 'Pension'),
          money('totalTax', 'Tax'),
          money('totalNet', 'Net paid'),
          text('journalReference', 'Journal'),
        ],
        summary: (rows) => [s('Runs', formatNumber(rows.length)), s('Total paid', formatMoneyCompact(sum(rows, 'totalNet')))],
      },
    ],
  },

  '/projects': {
    title: 'Projects',
    subtitle: 'Spend against budget for every project',
    tabs: [
      {
        id: 'projects',
        label: 'Projects',
        endpoint: '/projects',
        rowKey: byId,
        exportDataset: 'projects',
        columns: [
          twoLine('name', 'Project', (r) => r.code + (r.customerName ? ` · ${r.customerName}` : '')),
          date('startDate', 'Start'),
          money('budget', 'Budget'),
          money('spent', 'Spent'),
          progress('percentUsed', 'Budget used'),
          status('status'),
        ],
        summary: (rows) => [
          s('Projects', formatNumber(rows.length)),
          s('Total budget', formatMoneyCompact(sum(rows, 'budget'))),
          s('Spent', formatMoneyCompact(sum(rows, 'spent'))),
          s('Over budget', formatNumber(count(rows, (r) => r.isOverBudget)), count(rows, (r) => r.isOverBudget) ? 'bad' : 'good'),
        ],
      },
    ],
  },

  '/documents': {
    title: 'Documents',
    subtitle: 'Contracts, invoices and files attached to records',
    tabs: [
      {
        id: 'documents',
        label: 'Documents',
        endpoint: '/documents',
        rowKey: byId,
        empty: 'No documents uploaded yet.',
        columns: [
          twoLine('title', 'Title', (r) => r.fileName),
          text('category', 'Category'),
          text('relatedEntity', 'Linked to', { render: (r) => (r.relatedEntity ? `${r.relatedEntity} ${r.relatedEntityId ?? ''}` : '') }),
          num('sizeBytes', 'Size', () => 'bytes'),
          text('uploadedBy', 'Uploaded by'),
          date('uploadedAt', 'Uploaded'),
          {
            key: 'download',
            header: '',
            value: () => '',
            render: (r) => (
              <button className="icon-button" title="Download" aria-label="Download" onClick={() => downloadFile(`/documents/${r.id}/download`, r.fileName)}>
                <Download size={15} />
              </button>
            ),
          },
        ],
      },
    ],
  },

  '/risk': {
    title: 'Risk and audit',
    subtitle: 'Control alerts raised by the system, and a full trail of every change',
    tabs: [
      { id: 'open', label: 'Open alerts', endpoint: '/risk/alerts?resolved=false', rowKey: byId, columns: alertColumns(), empty: 'No open alerts.', summary: alertSummary },
      { id: 'all', label: 'All alerts', endpoint: '/risk/alerts', rowKey: byId, columns: alertColumns(), summary: alertSummary },
      {
        id: 'audit',
        label: 'Audit trail',
        endpoint: '/risk/audit-log?pageSize=200',
        select: (data) => data.items,
        rowKey: byId,
        exportDataset: 'audit-log',
        columns: [
          text('timestamp', 'When', { render: (r) => formatDateTime(r.timestamp) }),
          strong('userName', 'User'),
          text('action', 'Action', {
            render: (r) => <span className={r.action === 'Deleted' ? 'text-bad' : r.action === 'Added' ? 'text-good' : undefined}>{r.action}</span>,
          }),
          twoLine('entityName', 'Record', (r) => `#${r.entityId}`),
          text('changes', 'Details', { render: (r) => <code className="truncate cell-wide">{r.changes}</code> }),
        ],
      },
    ],
  },

  '/users': {
    title: 'Users',
    subtitle: 'Who can sign in, and what each role can see',
    tabs: [
      {
        id: 'users',
        label: 'Users',
        endpoint: '/users',
        rowKey: byId,
        columns: [
          twoLine('fullName', 'Name', (r) => r.username),
          text('role', 'Role'),
          text('lastLoginAt', 'Last sign-in', { render: (r) => (r.lastLoginAt ? formatDateTime(r.lastLoginAt) : <span className="muted">Never</span>) }),
          status('isActive', 'Status', (r) => (r.isActive ? 'Active' : 'Inactive')),
        ],
      },
    ],
  },
}

// ---------- Shared column sets ----------

function budgetColumns(): Column<Row>[] {
  return [
    twoLine('accountName', 'Account', (r) => `${r.accountCode} · ${r.type}`),
    money('budget', 'Budget'),
    money('actual', 'Actual'),
    {
      key: 'variance',
      header: 'Variance',
      value: (r) => r.variance,
      align: 'right',
      render: (r) => <span className={r.isUnfavourable ? 'text-bad' : 'text-good'}>{formatMoney(r.variance)}</span>,
    },
    {
      key: 'variancePercent',
      header: '%',
      value: (r) => r.variancePercent,
      align: 'right',
      render: (r) => (r.variancePercent === null ? '' : <span className={r.isUnfavourable ? 'text-bad' : 'text-good'}>{formatPercent(r.variancePercent)}</span>),
    },
  ]
}

function budgetSummary(rows: Row[]): Summary[] {
  const revenue = rows.filter((r) => r.type === 'Revenue')
  const expenses = rows.filter((r) => r.type === 'Expense')
  const net = sum(revenue, 'actual') - sum(expenses, 'actual')
  const plannedNet = sum(revenue, 'budget') - sum(expenses, 'budget')
  return [
    s('Revenue', `${formatMoneyCompact(sum(revenue, 'actual'))} of ${formatMoneyCompact(sum(revenue, 'budget'))}`),
    s('Expenses', `${formatMoneyCompact(sum(expenses, 'actual'))} of ${formatMoneyCompact(sum(expenses, 'budget'))}`),
    s('Net result', formatMoneyCompact(net), net >= plannedNet ? 'good' : 'bad'),
  ]
}

function orderColumns(partyKey: string, partyHeader: string, dateKey: string, dateHeader: string, invoiceKey: string): Column<Row>[] {
  return [
    strong('number', 'Order'),
    text(partyKey, partyHeader),
    date('orderDate', 'Ordered'),
    date(dateKey, dateHeader),
    text('warehouseCode', 'Warehouse'),
    text('lines', 'Items', { value: (r) => r.lines?.length ?? 0, render: (r) => `${r.lines?.length ?? 0} line${r.lines?.length === 1 ? '' : 's'}` }),
    money('total', 'Total'),
    status('status'),
    text(invoiceKey, 'Invoice'),
  ]
}

function orderSummary(openStatuses: string[], doneStatus: string) {
  return (rows: Row[]) => [
    s('Orders', formatNumber(rows.length)),
    s('Value', formatMoneyCompact(sum(rows.filter((r) => r.status !== 'Cancelled'), 'total'))),
    s('Open', formatNumber(count(rows, (r) => openStatuses.includes(r.status)))),
    s(doneStatus, formatNumber(count(rows, (r) => r.status === doneStatus)), 'good'),
  ]
}

function ticketColumns(): Column<Row>[] {
  return [
    strong('number', 'Ticket'),
    twoLine('subject', 'Subject', (r) => r.customerName),
    status('priority', 'Priority'),
    status('status'),
    text('assignedTo', 'Assigned to'),
    text('createdAt', 'Opened', { render: (r) => formatDateTime(r.createdAt) }),
    text('hoursToResolve', 'Resolved in', { render: (r) => (r.hoursToResolve === null ? '' : `${formatNumber(r.hoursToResolve)} h`) }),
  ]
}

function alertColumns(): Column<Row>[] {
  return [
    text('createdAt', 'Raised', { render: (r) => formatDateTime(r.createdAt) }),
    status('severity', 'Severity'),
    text('type', 'Type', { render: (r) => String(r.type).replace(/([a-z])([A-Z])/g, '$1 $2') }),
    text('message', 'What happened', { render: (r) => <span className="cell-wide">{r.message}</span> }),
    text('raisedBy', 'By'),
    status('isResolved', 'Status', (r) => (r.isResolved ? 'Resolved' : 'Open')),
  ]
}

function alertSummary(rows: Row[]): Summary[] {
  return [
    s('Alerts', formatNumber(rows.length)),
    s('High', formatNumber(count(rows, (r) => r.severity === 'High')), count(rows, (r) => r.severity === 'High' && !r.isResolved) ? 'bad' : undefined),
    s('Open', formatNumber(count(rows, (r) => !r.isResolved))),
  ]
}
