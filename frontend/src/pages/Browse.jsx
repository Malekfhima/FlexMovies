import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api/client'
import MovieCard from '../components/MovieCard'
import Pagination from '../components/Pagination'
import { MovieGridSkeleton } from '../components/Skeletons'
import EmptyState from '../components/EmptyState'
import { Clapperboard } from 'lucide-react'

const YEARS = Array.from({ length: 35 }, (_, i) => new Date().getFullYear() - i)

export default function Browse({ type = 'movie' }) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') || ''
  const genre = params.get('genre') || ''
  const year = params.get('year') || ''
  const sort = params.get('sort') || 'latest'
  const page = Number(params.get('page')) || 1

  const isSeries = type === 'series'
  const isAll = type === 'all'

  const [genres, setGenres] = useState([])
  const [movies, setMovies] = useState(null)
  const [meta, setMeta] = useState({ total: 0, last_page: 1 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/genres').then(({ data }) => setGenres(data.genres)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/movies', {
          params: {
            // type='all' : pas de filtre -> films ET séries mélangés
            ...(isAll ? {} : { type }),
            q,
            genre,
            year,
            sort,
            page,
            per_page: 12,
          },
        })
        setMovies(data.movies.data)
        setMeta({
          total: data.movies.meta?.total ?? 0,
          last_page: data.movies.meta?.last_page ?? 1,
        })
      } catch {
        setMovies([])
      } finally {
        setLoading(false)
      }
    }, q ? 300 : 0)
    return () => clearTimeout(timer)
  }, [type, q, genre, year, sort, page])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    next.delete('page')
    setParams(next, { replace: false })
  }

  const totalLabel = isAll
    ? `${meta.total} films et séries disponibles`
    : `${meta.total} ${isSeries ? 'séries' : 'films'} disponibles sur la plateforme`

  const heading = q
    ? `Résultats pour « ${q} »`
    : isSeries
      ? 'Toutes les séries'
      : isAll
        ? 'Explorer le catalogue'
        : 'Tous les films'

  return (
    <div className="section page-enter" style={{ paddingTop: 'calc(var(--nav-h) + 2.5rem)' }}>
      <div className="section-head">
        <div>
          <h1 style={{ fontSize: '2.2rem' }}>
            {q ? (
              <>Résultats pour « <span className="gradient-text">{q}</span> »</>
            ) : isSeries ? (
              <>Toutes les <span className="gradient-text">séries</span></>
            ) : isAll ? (
              <>Explorer le <span className="gradient-text">catalogue</span></>
            ) : (
              <>Tous les <span className="gradient-text">films</span></>
            )}
          </h1>
          <p className="section-sub">{totalLabel}</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="genre-chips">
          <button
            className={`genre-chip ${!genre ? 'active' : ''}`}
            onClick={() => setParam('genre', '')}
          >
            Tous
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              className={`genre-chip ${genre === g.name ? 'active' : ''}`}
              onClick={() => setParam('genre', genre === g.name ? '' : g.name)}
            >
              {g.name}
            </button>
          ))}
        </div>
        <div className="select-wrap">
          <select value={year} onChange={(e) => setParam('year', e.target.value)}>
            <option value="">Année</option>
            {YEARS.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="select-wrap">
          <select value={sort} onChange={(e) => setParam('sort', e.target.value)}>
            <option value="latest">Plus récents</option>
            <option value="rating">Mieux notés</option>
            <option value="views">Plus vus</option>
            <option value="year">Année ↓</option>
            <option value="title">Titre A→Z</option>
          </select>
        </div>
      </div>

      {loading ? (
        <MovieGridSkeleton count={12} />
      ) : movies && movies.length === 0 ? (
        <EmptyState
          icon={<Clapperboard size={26} />}
          title={isSeries ? 'Aucune série trouvée' : isAll ? 'Aucun contenu trouvé' : 'Aucun film trouvé'}
          text="Essayez de modifier vos filtres ou de chercher un autre titre."
          actionLabel={isSeries ? 'Voir toutes les séries' : 'Voir tout le catalogue'}
          actionTo={isSeries ? '/series' : isAll ? '/explorer' : '/films'}
        />
      ) : (
        <>
          <div className="movies-grid">
            {movies.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={meta.last_page}
            onChange={(p) => {
              const next = new URLSearchParams(params)
              next.set('page', String(p))
              setParams(next)
            }}
          />
        </>
      )}
    </div>
  )
}
