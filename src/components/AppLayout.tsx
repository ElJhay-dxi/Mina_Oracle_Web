import { Bell, LogOut, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { getKpis } from '../api/reports'
import { useAuth } from '../auth/useAuth'
import { navItems } from '../navigation'
import { Avatar } from './Avatar'

export function AppLayout() {
  const { user, signOut, hasRole } = useAuth()
  const location = useLocation()
  const visible = navItems.filter((item) => hasRole(item.roles))
  const groups = [...new Set(visible.map((item) => item.group))]
  const current = visible.find((item) =>
    item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path),
  )

  // Unresolved alerts for the bell (only people who can open Risk and audit)
  const canSeeAlerts = hasRole(['Admin', 'Auditor'])
  const [alerts, setAlerts] = useState(0)
  useEffect(() => {
    if (!canSeeAlerts) return
    getKpis()
      .then((k) => setAlerts(k.unresolvedAlerts))
      .catch(() => setAlerts(0))
  }, [canSeeAlerts, location.pathname])

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-mark">M</span>
          <span className="brand-text">
            <strong>Mina Oracle</strong>
            <span className="muted small">Accra · FY {new Date().getFullYear()}</span>
          </span>
        </Link>

        <nav className="nav">
          {groups.map((group) => (
            <div key={group} className="nav-group">
              {visible
                .filter((item) => item.group === group)
                .map((item) => (
                  <NavLink key={item.path} to={item.path} end={item.path === '/'} className="nav-link">
                    <item.icon size={17} strokeWidth={1.9} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-user">
          <Avatar name={user?.fullName ?? '?'} size={34} />
          <div className="sidebar-user-text">
            <strong>{user?.fullName}</strong>
            <span className="muted small">{user?.role}</span>
          </div>
          <button className="icon-button" onClick={signOut} title="Sign out" aria-label="Sign out">
            <LogOut size={17} />
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="crumb">
            {current && <current.icon size={17} strokeWidth={1.9} className="muted" />}
            <span>{current?.label ?? 'Mina Oracle'}</span>
          </div>

          <JumpTo />

          <div className="topbar-right">
            <span className="muted small today">
              {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
            </span>
            {canSeeAlerts && (
              <Link to="/risk" className="icon-button bell" title="Open alerts" aria-label="Open alerts">
                <Bell size={18} />
                {alerts > 0 && <span className="badge">{alerts > 99 ? '99+' : alerts}</span>}
              </Link>
            )}
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

// Quick navigation: type a module name and press Enter (Ctrl+K to focus)
function JumpTo() {
  const { hasRole } = useAuth()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    const allowed = navItems.filter((item) => hasRole(item.roles))
    return q ? allowed.filter((item) => item.label.toLowerCase().includes(q)) : allowed
  }, [query, hasRole])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (path: string) => {
    navigate(path)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  return (
    <div className="jump">
      <Search size={15} className="jump-icon" />
      <input
        ref={inputRef}
        value={query}
        placeholder="Jump to…"
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, matches.length - 1))
          if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0))
          if (e.key === 'Enter' && matches[active]) go(matches[active].path)
          if (e.key === 'Escape') inputRef.current?.blur()
        }}
      />
      <kbd>Ctrl K</kbd>
      {open && matches.length > 0 && (
        <div className="jump-menu">
          {matches.map((item, i) => (
            <button
              key={item.path}
              className={i === active ? 'jump-item active' : 'jump-item'}
              onMouseDown={(e) => {
                e.preventDefault()
                go(item.path)
              }}
              onMouseEnter={() => setActive(i)}
            >
              <item.icon size={16} strokeWidth={1.9} />
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
