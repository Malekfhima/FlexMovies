import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bookmark, Heart, Star } from 'lucide-react'
import api from '../api/client'
import Poster from './Poster'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function MovieCard({ movie, showActions = true }) {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [inWatchlist, setInWatchlist] = useState(Boolean(movie.in_watchlist))
  const [inFav, setInFav] = useState(Boolean(movie.in_favorites))
  const [busy, setBusy] = useState(false)

  const requireAuth = () => {
    if (!user) {
      toast.info('Connectez-vous pour utiliser cette fonctionnalité')
      navigate('/connexion')
      return false
    }
    return true
  }

  const toggleWatchlist = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy || !requireAuth()) return
    setBusy(true)
    try {
      const { data } = await api.post(`/watchlist/${movie.id}/toggle`)
      setInWatchlist(data.in_watchlist)
      toast[data.in_watchlist ? 'success' : 'info'](data.message)
    } catch {
      toast.error('Erreur réseau, réessayez')
    } finally {
      setBusy(false)
    }
  }

  const toggleFavorite = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy || !requireAuth()) return
    setBusy(true)
    try {
      const { data } = await api.post(`/favorites/${movie.id}/toggle`)
      setInFav(data.in_favorites)
      toast[data.in_favorites ? 'success' : 'info'](data.message)
    } catch {
      toast.error('Erreur réseau, réessayez')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Link to={`/film/${movie.id}`} className="movie-card" aria-label={movie.title}>
      <Poster src={movie.poster_url} title={movie.title} />
      <div className="movie-card-shade" />
      <div className="movie-card-top">
        {movie.type === 'series' ? (
          <span className="type-badge">Série</span>
        ) : (
          <span />
        )}
        <span className="rating-pill">
          <Star size={12} fill="currentColor" />
          {Number(movie.rating).toFixed(1)}
        </span>
      </div>
      <div className="movie-card-body">
        <h3>{movie.title}</h3>
        <div className="meta">
          <span>{movie.year}</span>
          {(movie.genres_list || []).slice(0, 2).map((g) => (
            <span key={g}>{g}</span>
          ))}
        </div>
        {showActions && (
          <div className="movie-card-actions">
            <button
              className={`mini-btn ${inWatchlist ? 'active' : ''}`}
              onClick={toggleWatchlist}
              title={inWatchlist ? 'Retirer de ma liste' : 'Ajouter à ma liste'}
            >
              <Bookmark size={15} fill={inWatchlist ? 'currentColor' : 'none'} />
            </button>
            <button
              className={`mini-btn ${inFav ? 'active' : ''}`}
              onClick={toggleFavorite}
              title={inFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            >
              <Heart size={15} fill={inFav ? 'currentColor' : 'none'} />
            </button>
          </div>
        )}
      </div>
    </Link>
  )
}
