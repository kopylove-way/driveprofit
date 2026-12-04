import { useState } from 'react'
import { useAuth } from '../lib/auth'

export default function Login() {
  const { signIn } = useAuth()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handle(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const err = await signIn(email.trim().toLowerCase(), password)
    if (err) setError('Неверный email или пароль')
    setLoading(false)
  }

  return (
    <div className="login-wrap">
      <div>
        <div className="login-logo">DriveProfit</div>
        <div className="login-sub" style={{ textAlign: 'center' }}>ForBest Autokool</div>
      </div>
      <form onSubmit={handle} style={{ width: '100%', maxWidth: 360 }}>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="field">
          <label>Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)}
            placeholder="вы@forbest.ee" autoComplete="username" required />
        </div>
        <div className="field">
          <label>Пароль</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)}
            autoComplete="current-password" required />
        </div>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Вход…' : 'Войти'}
        </button>
      </form>
    </div>
  )
}
