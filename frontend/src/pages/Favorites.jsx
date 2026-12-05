import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import api from '../api/client'
import MovieCard from '../components/MovieCard'
import EmptyState from '../components/EmptyState'
import { MovieGridSkeleton } from '../components/Skeletons'

export default function Favorites() {
  const [items, setItems] = useState(null)

  useEffect(() => {
    api
      .get('/favorites')
      .then(({ data }) => setItems(data.items))
      .catch(() => setItems([]))
  }, [])

  return (
    <div className="section page-enter" style={{ paddingTop: 'calc(var(--nav-h) + 2.5rem)' }}>
      <div className="section-head">
        <div>
          <h1 style={{ fontSize: '2.2rem' }}>
            Mes <span className="gradient-text">favoris</span>
          </h1>
          <p className="section-sub">Vos coups de cœur, réunis au même endroit</p>
        </div>
        <Link to="/films" className="btn btn-outline btn-sm">
          Découvrir des films
        </Link>
      </div>

      {items === null ? (
        <MovieGridSkeleton count={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart size={26} />}
          title="Aucun favori pour l'instant"
          text="Cliquez sur le cœur d'un film pour l'ajouter à vos favoris."
          actionLabel="Explorer le catalogue"
          actionTo="/films"
        />
      ) : (
        <div className="movies-grid">
          {items.map((it) => (
            <MovieCard key={it.id} movie={{ ...it.movie, in_favorites: true }} />
          ))}
        </div>
      )}
    </div>
  )
}
