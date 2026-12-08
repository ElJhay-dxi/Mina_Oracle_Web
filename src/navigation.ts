import {
  BookOpen,
  Boxes,
  FileText,
  FolderKanban,
  HandCoins,
  Headset,
  LayoutDashboard,
  PackageCheck,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Target,
  TrendingUp,
  Truck,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from './types/api'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
  roles: Role[] | 'any'
  group: number
}

// Same role rules as the API, so people only see what they can use
export const navItems: NavItem[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: 'any', group: 0 },
  { path: '/reports', label: 'Reports', icon: TrendingUp, roles: ['Admin', 'Finance', 'Auditor'], group: 0 },

  { path: '/ledger', label: 'General ledger', icon: BookOpen, roles: ['Admin', 'Finance', 'Auditor'], group: 1 },
  { path: '/receivables', label: 'Receivables', icon: HandCoins, roles: ['Admin', 'Finance', 'Sales'], group: 1 },
  { path: '/payables', label: 'Payables', icon: Receipt, roles: ['Admin', 'Finance', 'Procurement'], group: 1 },
  { path: '/budget', label: 'Budget', icon: Target, roles: ['Admin', 'Finance', 'Auditor'], group: 1 },
  { path: '/assets', label: 'Fixed assets', icon: Truck, roles: ['Admin', 'Finance', 'Auditor'], group: 1 },

  { path: '/sales-orders', label: 'Sales orders', icon: PackageCheck, roles: ['Admin', 'Sales'], group: 2 },
  { path: '/purchase-orders', label: 'Purchase orders', icon: ShoppingCart, roles: ['Admin', 'Procurement'], group: 2 },
  { path: '/inventory', label: 'Inventory', icon: Boxes, roles: ['Admin', 'Inventory', 'Procurement', 'Sales'], group: 2 },
  { path: '/quality', label: 'Quality', icon: ShieldCheck, roles: ['Admin', 'Inventory', 'Procurement'], group: 2 },
  { path: '/service', label: 'Service desk', icon: Headset, roles: ['Admin', 'Sales'], group: 2 },

  { path: '/hr', label: 'People and payroll', icon: Users, roles: ['Admin', 'HR'], group: 3 },
  { path: '/projects', label: 'Projects', icon: FolderKanban, roles: ['Admin', 'ProjectManager', 'Finance'], group: 3 },
  { path: '/documents', label: 'Documents', icon: FileText, roles: 'any', group: 3 },

  { path: '/risk', label: 'Risk and audit', icon: ShieldAlert, roles: ['Admin', 'Auditor'], group: 4 },
  { path: '/users', label: 'Users', icon: UserCog, roles: ['Admin'], group: 4 },
]
