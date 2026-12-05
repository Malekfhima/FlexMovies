import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="center-wrap page-enter" style={{ minHeight: '70vh' }}>
      <h1 className="display-font" style={{ fontSize: '7rem', lineHeight: 1 }}>
        4<span className="gradient-text">0</span>4
      </h1>
      <h2>Page introuvable</h2>
      <p className="muted">Le film ou la page que vous cherchez n'existe pas (ou a été déplacé).</p>
      <Link to="/" className="btn btn-primary">
        <Home size={16} /> Retour à l'accueil
      </Link>
    </div>
  )
}
