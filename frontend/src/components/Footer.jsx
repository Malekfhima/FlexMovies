import { Link } from 'react-router-dom'
import { Clapperboard } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <Link to="/" className="logo" style={{ fontSize: '1.9rem' }}>
            <span className="logo-mark">
              <Clapperboard size={16} />
            </span>
            MOVIEFLIX
          </Link>
          <p style={{ marginTop: '0.8rem' }}>
            Le meilleur du cinéma et des séries, en streaming premium. Sans publicité, sans
            compromis.
          </p>
        </div>
        <div>
          <h4>Découvrir</h4>
          <Link to="/films">Tous les films</Link>
          <Link to="/series">Les séries</Link>
          <Link to="/films?sort=rating">Mieux notés</Link>
          <Link to="/films?sort=latest">Nouveautés</Link>
        </div>
        <div>
          <h4>Mon compte</h4>
          <Link to="/watchlist">Ma watchlist</Link>
          <Link to="/favoris">Mes favoris</Link>
          <Link to="/profil">Mon profil</Link>
        </div>
        <div>
          <h4>À propos</h4>
          <Link to="/inscription">Créer un compte</Link>
          <Link to="/connexion">Se connecter</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© 2026 MovieFlix. Tous droits réservés.</span>
      </div>
    </footer>
  )
}
