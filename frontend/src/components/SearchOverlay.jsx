import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Search, X } from 'lucide-react'
import api from '../api/client'
import MovieCard from './MovieCard'
import { Spinner } from './Skeletons'

export default function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (open) {
      setQuery('')
      setResults(null)
      setTimeout(() => inputRef.current?.focus(), 80)
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  useEffect(() => {
    if (!open || !query.trim()) {
      setResults(null)
      return undefined
    }
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/movies', {
          params: { q: query.trim(), per_page: 8 },
        })
        setResults(data.movies.data)
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [query, open])

  if (!open) return null

  const goBrowse = () => {
    onClose()
    navigate(`/films?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div className="search-overlay">
      <div className="search-overlay-inner">
        <div className="search-box">
          <Search size={30} color="var(--text-3)" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un film, un réalisateur, un genre…"
            onKeyDown={(e) => e.key === 'Enter' && query.trim() && goBrowse()}
          />
          <button className="search-close" onClick={onClose} aria-label="Fermer la recherche">
            <X size={20} />
          </button>
        </div>

        {loading && <Spinner />}

        {!loading && query.trim() && results?.length === 0 && (
          <p className="search-hint">
            Aucun résultat pour « {query} ». Essayez un autre titre.
          </p>
        )}

        {!query.trim() && (
          <p className="search-hint">
            Tapez au moins 2 caractères pour lancer la recherche…
          </p>
        )}

        {results && results.length > 0 && (
          <>
            <div className="search-results">
              {results.map((m) => (
                <MovieCard key={m.id} movie={m} showActions={false} />
              ))}
            </div>
            <div className="text-center mt-3">
              <button className="btn btn-outline" onClick={goBrowse}>
                Voir tous les résultats <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
