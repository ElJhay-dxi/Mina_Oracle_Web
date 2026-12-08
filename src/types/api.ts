// Shapes returned by the Mina_Oracle API

export type Role =
  | 'Admin'
  | 'Finance'
  | 'Procurement'
  | 'Sales'
  | 'Inventory'
  | 'HR'
  | 'ProjectManager'
  | 'Auditor'

export interface LoginResponse {
  token: string
  expiresAt: string
  username: string
  fullName: string
  role: Role
}

export interface CurrentUser {
  username: string
  fullName: string
  role: Role
  expiresAt: string
}

export interface Dashboard {
  asOf: string
  cashAndBank: number
  receivablesOpen: number
  receivablesOverdue: number
  payablesOpen: number
  payablesOverdue: number
  revenueThisMonth: number
  expensesThisMonth: number
  netProfitThisMonth: number
  inventoryValue: number
  lowStockItems: number
  openSalesOrders: number
  openPurchaseOrders: number
  openTickets: number
  activeEmployees: number
  unresolvedAlerts: number
}

export interface MonthlyTrend {
  month: string
  revenue: number
  expenses: number
  netProfit: number
  cashIn: number
  cashOut: number
}

export interface AttentionItem {
  kind: 'Receivable' | 'Payable' | 'Stock' | 'Ticket' | 'Alert'
  title: string
  detail: string
  amount: number | null
  link: string
  severity: 'high' | 'medium' | 'low'
}

export interface Activity {
  journalEntryId: number
  date: string
  reference: string
  description: string
  source: string
  amount: number
  createdAt: string
}

export interface CashFlowMonth {
  month: string
  openingCash: number
  expectedReceipts: number
  expectedPayments: number
  payroll: number
  otherNetFlow: number
  netFlow: number
  closingCash: number
}

export interface CashFlowForecast {
  generatedAt: string
  openingCash: number
  averageOtherMonthlyFlow: number
  historyMonthsUsed: number
  months: CashFlowMonth[]
  assumptions: string[]
}

export interface StatementLine {
  accountId: number
  code: string
  name: string
  amount: number
}

export interface ProfitAndLoss {
  from: string
  to: string
  revenue: StatementLine[]
  totalRevenue: number
  expenses: StatementLine[]
  totalExpenses: number
  netProfit: number
}

export interface BalanceSheet {
  asOf: string
  assets: StatementLine[]
  totalAssets: number
  liabilities: StatementLine[]
  totalLiabilities: number
  equity: StatementLine[]
  earningsToDate: number
  totalEquity: number
  totalLiabilitiesAndEquity: number
  isBalanced: boolean
}

export interface InvoiceAnomaly {
  invoiceId: number
  reference: string
  supplierId: number
  supplierName: string
  invoiceDate: string
  amount: number
  typicalAmount: number
  score: number
  reason: string
}
