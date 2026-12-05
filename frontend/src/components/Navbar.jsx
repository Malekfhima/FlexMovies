import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Bookmark,
  ChevronDown,
  Clapperboard,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { initials } from '../utils/format'

export default function Navbar({ onOpenSearch }) {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  const handleLogout = async () => {
    setMenuOpen(false)
    await logout()
    toast.info('Vous êtes déconnecté')
    navigate('/')
  }

  const linkClass = ({ isActive }) => `nav-link ${isActive ? 'active' : ''}`

  return (
    <>
      <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="navbar-inner">
          <Link to="/" className="logo" onClick={() => setMobileOpen(false)}>
            <span className="logo-mark">
              <Clapperboard size={18} />
            </span>
            MOVIEFLIX
          </Link>

          <nav className="nav-links">
            <NavLink to="/" end className={linkClass}>Accueil</NavLink>
            <NavLink to="/films" className={linkClass}>Films</NavLink>
            <NavLink to="/series" className={linkClass}>Séries</NavLink>
            {user && (
              <>
                <NavLink to="/watchlist" className={linkClass}>
                  <Bookmark size={15} style={{ marginRight: 4 }} /> Ma liste
                </NavLink>
                <NavLink to="/favoris" className={linkClass}>
                  <Heart size={15} style={{ marginRight: 4 }} /> Favoris
                </NavLink>
                {user.role === 'admin' && (
                  <NavLink to="/admin" className={linkClass}>
                    <LayoutDashboard size={15} style={{ marginRight: 4 }} /> Admin
                  </NavLink>
                )}
              </>
            )}
          </nav>

          <div className="navbar-actions">
            <button className="nav-icon-btn" onClick={onOpenSearch} aria-label="Rechercher">
              <Search size={18} />
            </button>

            {user ? (
              <div className="dropdown" ref={dropdownRef}>
                {/* L'avatar redirige directement vers le profil */}
                <Link
                  to="/profil"
                  className="avatar-btn"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Mon profil"
                  title="Mon profil"
                >
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt={user.username} />
                  ) : (
                    initials(user.username)
                  )}
                </Link>
                {/* Le chevron à côté ouvre le menu utilisateur */}
                <button
                  type="button"
                  className={`avatar-caret ${menuOpen ? 'open' : ''}`}
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label="Menu utilisateur"
                  aria-expanded={menuOpen}
                  title="Menu utilisateur"
                >
                  <ChevronDown size={13} />
                </button>
                <div className={`dropdown-menu ${menuOpen ? 'open' : ''}`}>
                  <div className="dropdown-header">
                    <strong>{user.username}</strong>
                    <span>{user.email}</span>
                  </div>
                  <Link to="/profil" className="dropdown-item" onClick={() => setMenuOpen(false)}>
                    <Settings size={16} /> Mon profil
                  </Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" className="dropdown-item" onClick={() => setMenuOpen(false)}>
                      <LayoutDashboard size={16} /> Panneau admin
                    </Link>
                  )}
                  <div className="dropdown-item" style={{ pointerEvents: 'none', fontSize: '0.75rem', color: 'var(--text-3)', padding: '0.4rem 0.8rem' }}>
                    Connecté en tant que {user.role === 'admin' ? 'admin' : 'membre'}
                  </div>
                  <button className="dropdown-item danger" onClick={handleLogout}>
                    <LogOut size={16} /> Déconnexion
                  </button>
                </div>
              </div>
            ) : (
              <>
                <Link to="/connexion" className="btn btn-outline btn-sm">Connexion</Link>
                <Link to="/inscription" className="btn btn-primary btn-sm">Inscription</Link>
              </>
            )}

            <button
              className="nav-icon-btn mobile-toggle"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobile-menu">
          <NavLink to="/" end className={linkClass} onClick={() => setMobileOpen(false)}>Accueil</NavLink>
          <NavLink to="/films" className={linkClass} onClick={() => setMobileOpen(false)}>Films</NavLink>
          <NavLink to="/series" className={linkClass} onClick={() => setMobileOpen(false)}>Séries</NavLink>
          {user && (
            <>
              <NavLink to="/watchlist" className={linkClass} onClick={() => setMobileOpen(false)}>Ma liste</NavLink>
              <NavLink to="/favoris" className={linkClass} onClick={() => setMobileOpen(false)}>Favoris</NavLink>
              <NavLink to="/profil" className={linkClass} onClick={() => setMobileOpen(false)}>Mon profil</NavLink>
              {user.role === 'admin' && (
                <NavLink to="/admin" className={linkClass} onClick={() => setMobileOpen(false)}>Panneau admin</NavLink>
              )}
            </>
          )}
        </div>
      )}
    </>
  )
}
