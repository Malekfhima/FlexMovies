import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, Mail, Sparkles, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Register() {
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (password !== confirm) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    const res = await register(username.trim(), email.trim(), password)
    if (res.ok) {
      toast.success(`Bienvenue, ${res.data.user.username} !`)
      navigate('/', { replace: true })
    } else {
      setError(res.message)
    }
  }

  return (
    <div className="auth-shell page-enter">
      <div className="auth-glow" />
      <div className="auth-glow-2" />
      <div className="auth-card">
        <h1>Créer un compte</h1>
        <p className="auth-sub">Rejoignez MovieFlix et commencez à explorer</p>

        {error && <div className="form-error mb-2" style={{ background: 'rgba(255,77,106,0.1)', padding: '0.7rem 1rem', borderRadius: 10, border: '1px solid rgba(255,77,106,0.3)' }}>{error}</div>}

        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="r-user">Nom d'utilisateur</label>
            <div className="input-icon-wrap">
              <User size={16} className="input-icon" />
              <input id="r-user" className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="3 caractères minimum" minLength={3} required autoFocus />
            </div>
          </div>
          <div className="field">
            <label htmlFor="r-email">Email</label>
            <div className="input-icon-wrap">
              <Mail size={16} className="input-icon" />
              <input id="r-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="r-pass">Mot de passe</label>
            <div className="input-icon-wrap">
              <KeyRound size={16} className="input-icon" />
              <input
                id="r-pass"
                type={showPw ? 'text' : 'password'}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="6 caractères minimum"
                minLength={6}
                required
                style={{ paddingRight: '2.7rem' }}
              />
              <button type="button" onClick={() => setShowPw((v) => !v)} style={{ position: 'absolute', right: '0.9rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-3)' }} aria-label="Afficher le mot de passe">
                {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>
          <div className="field">
            <label htmlFor="r-confirm">Confirmer le mot de passe</label>
            <input id="r-confirm" type="password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Répétez le mot de passe" required />
          </div>
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            <Sparkles size={18} /> S'inscrire gratuitement
          </button>
        </form>

        <p className="auth-switch">
          Déjà membre ? <Link to="/connexion">Connectez-vous</Link>
        </p>
      </div>
    </div>
  )
}
