import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, Bookmark, Camera, Heart, LogOut, MessageSquare, Save, Trash2 } from 'lucide-react'
import api from '../api/client'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatDate, initials } from '../utils/format'

export default function Profile() {
  const { user, refreshUser, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({ username: '', email: '', bio: '', password: '' })
  const [avatarFile, setAvatarFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [stats, setStats] = useState(null)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const fileRef = useRef(null)

  // Aperçu blob unique par image choisie (libéré proprement à chaque changement)
  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(null)
      return undefined
    }
    const url = URL.createObjectURL(avatarFile)
    setAvatarPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [avatarFile])

  useEffect(() => {
    if (user) {
      setForm({ username: user.username, email: user.email, bio: user.bio || '', password: '' })
    }
    api
      .get('/profile')
      .then(({ data }) => setStats(data.stats))
      .catch(() => {})
  }, [user])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const handleDeleteAccount = async () => {
    setDeleting(true)
    try {
      await api.delete('/profile')
      setConfirmDelete(false)
      // Nettoie le token + l'utilisateur stockés et l'état React
      await logout()
      toast.success('Votre compte a été supprimé. Au revoir !')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(err.response?.data?.message || "Erreur lors de la suppression du compte")
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('username', form.username)
      fd.append('email', form.email)
      fd.append('bio', form.bio)
      if (form.password) fd.append('password', form.password)
      if (avatarFile) fd.append('avatar', avatarFile)

      const { data } = await api.put('/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      localStorage.setItem('movieflex_user', JSON.stringify(data.user))
      await refreshUser()
      toast.success(data.message)
      setForm((f) => ({ ...f, password: '' }))
      setAvatarFile(null)
    } catch (err) {
      const errors = err.response?.data?.errors
      const msg = errors ? Object.values(errors)[0]?.[0] : 'Erreur lors de la mise à jour'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  if (!user) return null

  return (
    <div className="section page-enter" style={{ paddingTop: 'calc(var(--nav-h) + 2.5rem)', maxWidth: 1000 }}>
      <div className="section-head">
        <div>
          <h1 style={{ fontSize: '2.2rem' }}>
            Mon <span className="gradient-text">profil</span>
          </h1>
          <p className="section-sub">Gérez vos informations personnelles</p>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="stat-cards profile-stats">
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-icon"><MessageSquare size={20} /></span>
            </div>
            <div className="value">{stats.reviews}</div>
            <div className="label">Avis publiés</div>
          </div>
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-icon"><Heart size={20} /></span>
            </div>
            <div className="value">{stats.favorites}</div>
            <div className="label">Favoris</div>
          </div>
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-icon"><Bookmark size={20} /></span>
            </div>
            <div className="value">{stats.watchlist}</div>
            <div className="label">Dans ma liste</div>
          </div>
          <div className="stat-card">
            <div className="stat-top">
              <span className="stat-icon"><Camera size={20} /></span>
            </div>
            <div className="value">{user.role === 'admin' ? 'Admin' : 'Membre'}</div>
            <div className="label">Rôle</div>
          </div>
        </div>
      )}

      <div className="panel profile-grid">
        {/* Avatar */}
        <div className="profile-avatar-col">
          <div
            className="avatar-btn profile-avatar"
            onClick={() => fileRef.current?.click()}
          >
            {avatarPreview ? (
              <img src={avatarPreview} alt="Aperçu" />
            ) : user.avatar_url ? (
              <img src={user.avatar_url} alt={user.username} />
            ) : (
              initials(user.username)
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
          />
          <button className="btn btn-outline btn-sm mt-2" onClick={() => fileRef.current?.click()}>
            <Camera size={14} /> Changer l'avatar
          </button>
          <p className="muted mt-2" style={{ fontSize: '0.78rem' }}>
            Membre depuis le {formatDate(user.created_at)}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSave}>
          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="p-username">Nom d'utilisateur</label>
              <input id="p-username" className="input" value={form.username} onChange={set('username')} minLength={3} required />
            </div>
            <div className="field">
              <label htmlFor="p-email">Email</label>
              <input id="p-email" type="email" className="input" value={form.email} onChange={set('email')} required />
            </div>
          </div>
          <div className="field">
            <label htmlFor="p-bio">Bio</label>
            <textarea id="p-bio" className="textarea" value={form.bio} onChange={set('bio')} placeholder="Parlez de vous, de vos goûts ciné…" maxLength={1000} />
          </div>
          <div className="field">
            <label htmlFor="p-password">Nouveau mot de passe <span className="muted">(laisser vide pour ne pas changer)</span></label>
            <input id="p-password" type="password" className="input" value={form.password} onChange={set('password')} minLength={6} autoComplete="new-password" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
            <Link to="/watchlist" className="btn btn-outline">Ma watchlist</Link>
          </div>
          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '1.4rem 0' }} />
          <div className="flex gap-2 wrap">
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                await logout()
                toast.info('Vous êtes déconnecté')
                navigate('/')
              }}
            >
              <LogOut size={16} /> Déconnexion
            </button>
            <button type="button" className="btn btn-ghost" style={{ color: 'var(--error)' }} onClick={() => setConfirmDelete(true)}>
              <Trash2 size={16} /> Supprimer mon compte
            </button>
          </div>
        </form>
      </div>

      {/* Modale de confirmation de suppression du compte */}
      <Modal
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
        title="Supprimer mon compte ?"
        footer={
          <>
            <button type="button" className="btn btn-ghost" disabled={deleting} onClick={() => setConfirmDelete(false)}>
              Annuler
            </button>
            <button type="button" className="btn btn-danger" disabled={deleting} onClick={handleDeleteAccount}>
              <Trash2 size={16} /> {deleting ? 'Suppression…' : 'Oui, supprimer définitivement'}
            </button>
          </>
        }
      >
        <div className="flex gap-2" style={{ alignItems: 'flex-start' }}>
          <AlertTriangle size={22} style={{ color: 'var(--error)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <p>
              Cette action est <strong>irréversible</strong>. Votre compte, vos favoris, votre watchlist, vos avis
              et votre progression de visionnage seront <strong>définitivement supprimés</strong>.
            </p>
            <p className="muted mt-2" style={{ fontSize: '0.85rem' }}>
              Êtes-vous sûr de vouloir continuer ?
            </p>
          </div>
        </div>
      </Modal>
    </div>
  )
}
