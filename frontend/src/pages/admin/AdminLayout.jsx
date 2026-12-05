import { useEffect } from 'react'
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Clapperboard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Tv,
  User,
  Users,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { initials } from '../../utils/format'

const buildSections = (isAdmin) => [
  {
    label: 'Vue générale',
    links: [{ to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Gestion',
    links: [
      { to: '/admin/films', label: 'Films', icon: Clapperboard },
      { to: '/admin/series', label: 'Séries', icon: Tv },
      // La gestion des utilisateurs & rôles est réservée à l'admin
      ...(isAdmin ? [{ to: '/admin/utilisateurs', label: 'Utilisateurs', icon: Users }] : []),
    ],
  },
  {
    label: 'Analyse',
    links: [{ to: '/admin/statistiques', label: 'Statistiques', icon: BarChart3 }],
  },
]

const ROLE_LABELS = { admin: 'Administrateur', moderateur: 'Modérateur', spectateur: 'Spectateur' }

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  // Remonter en haut à chaque changement de page admin
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  const handleLogout = async () => {
    await logout()
    toast.info('Vous êtes déconnecté')
    navigate('/')
  }

  const sections = buildSections(user?.role === 'admin')

  return (
    <div className="admin-shell page-enter">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <span className="logo-mark">
            <Clapperboard size={16} />
          </span>
          <span className="logo">MOVIEFLIX</span>
        </Link>

        {sections.map((section) => (
          <div key={section.label} style={{ width: '100%' }}>
            <div className="admin-nav-section">{section.label}</div>
            {section.links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className="admin-nav-link">
                <span className="nav-ico">
                  <l.icon size={16} />
                </span>
                {l.label}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-nav-link">
            <span className="nav-ico">
              <ExternalLink size={16} />
            </span>
            Voir le site
          </Link>
          {user && (
            <>
              <Link to="/profil" className="admin-nav-link">
                <span className="nav-ico">
                  <User size={16} />
                </span>
                Mon profil
              </Link>
              <button className="admin-nav-link admin-logout" onClick={handleLogout}>
                <span className="nav-ico">
                  <LogOut size={16} />
                </span>
                Déconnexion
              </button>
              <div className="admin-user-mini">
                <span className="mini-avatar">{user.avatar_url ? <img src={user.avatar_url} alt="" style={{ width: '100%', height: '100%', borderRadius: 10, objectFit: 'cover' }} /> : initials(user.username)}</span>
                <div>
                  <strong>{user.username}</strong>
                  <span>
                    <ShieldCheck size={11} style={{ verticalAlign: '-1px', marginRight: 2 }} />
                    {ROLE_LABELS[user.role] ?? user.role}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}
