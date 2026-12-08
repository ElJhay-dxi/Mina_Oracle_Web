import type {
  Activity,
  AttentionItem,
  BalanceSheet,
  CashFlowForecast,
  Dashboard,
  InvoiceAnomaly,
  MonthlyTrend,
  ProfitAndLoss,
} from '../types/api'
import { api } from './client'

export const getKpis = () => api<Dashboard>('/integration/kpis')
export const getTrend = (months = 6) => api<MonthlyTrend[]>(`/integration/trend?months=${months}`)
export const getAttention = () => api<AttentionItem[]>('/integration/attention')
export const getActivity = (take = 8) => api<Activity[]>(`/integration/activity?take=${take}`)

export const getForecast = (months = 6) => api<CashFlowForecast>(`/reports/ai/cash-flow-forecast?months=${months}`)
export const getAnomalies = () => api<InvoiceAnomaly[]>('/reports/ai/invoice-anomalies')
export const getProfitAndLoss = (from: string, to: string) =>
  api<ProfitAndLoss>(`/reports/profit-and-loss?from=${from}&to=${to}`)
export const getBalanceSheet = () => api<BalanceSheet>('/reports/balance-sheet')

export const loadSampleData = () => api<{ message: string }>('/admin/demo-data', { method: 'POST' })
