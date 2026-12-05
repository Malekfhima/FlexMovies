import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Eye, Play, Star } from 'lucide-react'
import api from '../api/client'
import MovieCard from '../components/MovieCard'
import { RowSkeleton } from '../components/Skeletons'
import { formatNumber } from '../utils/format'

export default function Home() {
  const [featured, setFeatured] = useState([])
  const [latest, setLatest] = useState([])
  const [latestSeries, setLatestSeries] = useState([])
  const [genres, setGenres] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [featRes, latestRes, genresRes] = await Promise.all([
          api.get('/movies/featured'),
          api.get('/movies/latest'),
          api.get('/genres'),
        ])
        setFeatured(featRes.data.movies)
        setLatest(latestRes.data.movies)
        setGenres(genresRes.data.genres)
        // Requête isolée : une panne n'empêche pas le reste de la page de charger
        api.get('/movies/latest-series')
          .then(({ data }) => setLatestSeries(data.movies))
          .catch(() => {})
      } catch {
        // erreur réseau silencieuse
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const hero = featured[0]
  const heroWords = hero ? hero.title.split(' ') : []
  const heroLast = heroWords.pop()
  const heroRest = heroWords.join(' ')

  return (
    <div className="page-enter">
      {/* HERO */}
      {hero && (
        <section className="hero">
          <div
            className="hero-backdrop"
            style={{ backgroundImage: `url(${hero.poster_url})` }}
          />
          <div className="hero-overlay" />
          <div className="hero-content">
            <span className="hero-badge">
              <span className="dot" /> À la une cette semaine
            </span>
            <h1>
              {heroRest && <>{heroRest} </>}
              <span className="gradient-text">{heroLast}</span>
            </h1>
            <div className="hero-meta">
              <span className="chip">
                <Star size={14} color="var(--warning)" fill="currentColor" />{' '}
                {Number(hero.rating).toFixed(1)}/5
              </span>
              <span className="chip">{hero.year}</span>
              {hero.duration && (
                <span className="chip">
                  <Clock size={13} /> {hero.duration} min
                </span>
              )}
              <span className="chip">
                <Eye size={13} /> {formatNumber(hero.views_count)} vues
              </span>
            </div>
            <p className="lead">{hero.description}</p>
            <div className="hero-actions">
              <Link to={`/film/${hero.id}`} className="btn btn-primary btn-lg">
                <Play size={18} fill="currentColor" />
                {hero.type === 'series' ? 'Voir la série' : 'Voir le film'}
              </Link>
              <Link to="/films" className="btn btn-outline btn-lg">
                Explorer le catalogue
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <div className="num">{featured.length}+</div>
                <div className="lbl">Films à la une</div>
              </div>
              <div className="hero-stat">
                <div className="num">{genres.length}</div>
                <div className="lbl">Genres</div>
              </div>
              <div className="hero-stat">
                <div className="num">4K</div>
                <div className="lbl">Qualité HD</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* FEATURED ROW */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>À la une</h2>
            <p className="section-sub">Les contenus les mieux notés de la plateforme</p>
          </div>
          <Link to="/films?sort=rating" className="see-all">
            Voir tout <ArrowRight size={16} />
          </Link>
        </div>
        {loading ? (
          <RowSkeleton />
        ) : (
          <div className="row-scroller">
            {featured.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        )}
      </section>

      {/* GENRES */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Explorer par genre</h2>
            <p className="section-sub">Trouvez votre prochaine obsession</p>
          </div>
        </div>
        <div className="genre-chips" style={{ gap: '0.7rem' }}>
          {genres.map((g) => (
            <Link
              key={g.id}
              to={`/explorer?genre=${encodeURIComponent(g.name)}`}
              className="genre-chip"
              style={{ fontSize: '0.95rem', padding: '0.6rem 1.3rem' }}
            >
              {g.name}
              <span className="muted" style={{ marginLeft: 6 }}>({g.total_count})</span>
            </Link>
          ))}
        </div>
      </section>

      {/* LATEST (films) */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Dernières sorties</h2>
            <p className="section-sub">Les films fraîchement ajoutés au catalogue</p>
          </div>
          <Link to="/films?sort=latest" className="see-all">
            Voir tout <ArrowRight size={16} />
          </Link>
        </div>
        {loading ? (
          <RowSkeleton />
        ) : latest.length === 0 ? (
          <p className="muted" style={{ padding: '1.5rem 0' }}>Aucun film pour le moment.</p>
        ) : (
          <div className="row-scroller">
            {latest.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        )}
      </section>

      {/* SÉRIES RÉCENTES */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Séries récentes</h2>
            <p className="section-sub">Les dernières séries ajoutées, saison par saison</p>
          </div>
          <Link to="/series" className="see-all">
            Voir tout <ArrowRight size={16} />
          </Link>
        </div>
        {loading ? (
          <RowSkeleton />
        ) : latestSeries.length === 0 ? (
          <p className="muted" style={{ padding: '1.5rem 0' }}>
            Aucune série pour le moment — revenez bientôt !
          </p>
        ) : (
          <div className="row-scroller">
            {latestSeries.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="section">
        <div
          className="empty-state"
          style={{
            background:
              'linear-gradient(135deg, rgba(229,9,20,0.12), rgba(139,92,246,0.1))',
            border: '1px solid rgba(229,9,20,0.25)',
          }}
        >
          <h2 style={{ fontSize: '1.9rem', marginBottom: '0.6rem' }}>
            Rejoignez <span className="gradient-text">MovieFlix</span>
          </h2>
          <p>
            Créez votre watchlist, notez vos films préférés et gardez une trace de tout ce que
            vous voulez voir.
          </p>
          <div className="flex gap-2 wrap" style={{ justifyContent: 'center', marginTop: '1.4rem' }}>
            <Link to="/inscription" className="btn btn-primary btn-lg">Créer un compte gratuit</Link>
            <Link to="/connexion" className="btn btn-outline btn-lg">Se connecter</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
