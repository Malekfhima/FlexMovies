import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, CheckCircle2, Eye, Trash2 } from 'lucide-react'
import api from '../api/client'
import MovieCard from '../components/MovieCard'
import EmptyState from '../components/EmptyState'
import { MovieGridSkeleton } from '../components/Skeletons'
import { useToast } from '../context/ToastContext'
import { formatDate } from '../utils/format'

export default function Watchlist() {
  const [items, setItems] = useState(null)
  const toast = useToast()

  const load = async () => {
    try {
      const { data } = await api.get('/watchlist')
      setItems(data.items)
    } catch {
      setItems([])
    }
  }

  useEffect(() => {
    load()
  }, [])

  const toggleWatched = async (movieId) => {
    try {
      const { data } = await api.post(`/watchlist/${movieId}/watched`)
      setItems((prev) =>
        prev.map((it) =>
          it.movie.id === movieId ? { ...it, watched: data.watched } : it,
        ),
      )
      toast.info(data.message)
    } catch {
      toast.error('Erreur réseau')
    }
  }

  const remove = async (movieId) => {
    try {
      const { data } = await api.post(`/watchlist/${movieId}/toggle`)
      setItems((prev) => prev.filter((it) => it.movie.id !== movieId))
      toast.info(data.message)
    } catch {
      toast.error('Erreur réseau')
    }
  }

  return (
    <div className="section page-enter" style={{ paddingTop: 'calc(var(--nav-h) + 2.5rem)' }}>
      <div className="section-head">
        <div>
          <h1 style={{ fontSize: '2.2rem' }}>
            Ma <span className="gradient-text">watchlist</span>
          </h1>
          <p className="section-sub">Vos films à regarder plus tard</p>
        </div>
        <Link to="/films" className="btn btn-outline btn-sm">
          Découvrir des films
        </Link>
      </div>

      {items === null ? (
        <MovieGridSkeleton count={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Bookmark size={26} />}
          title="Votre watchlist est vide"
          text="Ajoutez des films pour les retrouver ici et ne jamais oublier quoi regarder."
          actionLabel="Explorer le catalogue"
          actionTo="/films"
        />
      ) : (
        <>
          <div className="movies-grid">
            {items.map((it) => (
              <div key={it.id} style={{ position: 'relative' }}>
                <MovieCard movie={{ ...it.movie, in_watchlist: true }} />
                <div
                  className="flex gap-1 mt-1"
                  style={{ justifyContent: 'center', marginTop: '0.6rem' }}
                >
                  <button
                    className={`btn btn-sm ${it.watched ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => toggleWatched(it.movie.id)}
                    title={it.watched ? 'Marquer comme à voir' : 'Marquer comme vu'}
                  >
                    <Eye size={14} /> {it.watched ? 'Vu' : 'À voir'}
                  </button>
                  <button className="btn btn-sm btn-danger" onClick={() => remove(it.movie.id)} title="Retirer">
                    <Trash2 size={14} />
                  </button>
                </div>
                <div
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    zIndex: 3,
                    fontSize: '0.7rem',
                    color: 'var(--text-3)',
                  }}
                  title={`Ajouté le ${formatDate(it.added_at)}`}
                >
                  {it.watched && <CheckCircle2 size={16} color="var(--success)" />}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
