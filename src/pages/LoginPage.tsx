import { BookOpen, Boxes, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/useAuth'

export function LoginPage() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={from} replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(username.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-screen">
      <section className="login-intro">
        <div className="brand">
          <span className="brand-mark">M</span>
          <strong>Mina Oracle</strong>
        </div>
        <h1>Finance, stock and people in one place.</h1>
        <ul className="login-points">
          <li>
            <BookOpen size={18} /> Every sale, bill and payroll run lands in one balanced ledger
          </li>
          <li>
            <Boxes size={18} /> Live stock across warehouses, with shipping blocked when stock runs out
          </li>
          <li>
            <ShieldCheck size={18} /> Role-based access, control alerts and a full audit trail
          </li>
        </ul>
      </section>

      <form className="card login-card" onSubmit={handleSubmit}>
        <h2>Sign in</h2>
        <p className="muted">Use your Mina Oracle account</p>

        <label className="field">
          <span>Username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
        </label>

        <label className="field">
          <span>Password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>

        {error && <p className="error">{error}</p>}

        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
