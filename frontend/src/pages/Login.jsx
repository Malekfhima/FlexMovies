import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, LogIn, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Login() {
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')

  const from = location.state?.from || '/'

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    const res = await login(username.trim(), password)
    if (res.ok) {
      toast.success(`Bienvenue, ${res.data.user.username} !`)
      navigate(from, { replace: true })
    } else {
      setError(res.message)
    }
  }

  return (
    <div className="auth-shell page-enter">
      <div className="auth-glow" />
      <div className="auth-glow-2" />
      <div className="auth-card">
        <h1>Connexion</h1>
        <p className="auth-sub">Retrouvez votre watchlist et vos favoris</p>

        {error && <div className="form-error mb-2" style={{ background: 'rgba(255,77,106,0.1)', padding: '0.7rem 1rem', borderRadius: 10, border: '1px solid rgba(255,77,106,0.3)' }}>{error}</div>}

        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="l-user">Nom d'utilisateur ou email</label>
            <div className="input-icon-wrap">
              <User size={16} className="input-icon" />
              <input
                id="l-user"
                className="input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="ex : mouna"
                required
                autoFocus
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor="l-pass">Mot de passe</label>
            <div className="input-icon-wrap">
              <KeyRound size={16} className="input-icon" />
              <input
                id="l-pass"
                type={showPw ? 'text' : 'password'}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{ paddingRight: '2.7rem' }}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                style={{ position: 'absolute', right: '0.9rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-3)' }}
                aria-label="Afficher le mot de passe"
              >
                {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            <LogIn size={18} /> Se connecter
          </button>
        </form>

        <p className="auth-switch">
          Pas encore de compte ? <Link to="/inscription">Inscrivez-vous gratuitement</Link>
        </p>

        <div className="auth-divider" style={{ display: 'flex', alignItems: 'center', gap: '1rem', margin: '1.2rem 0', color: 'var(--text-3)', fontSize: '0.8rem' }}>
          <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
          Comptes de démo
          <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        </div>
        <p className="muted text-center" style={{ fontSize: '0.82rem', lineHeight: 1.8 }}>
          Compte de démo admin : <code>admin</code> / <code>admin123</code>
        </p>
      </div>
    </div>
  )
}
