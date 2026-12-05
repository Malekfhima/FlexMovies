import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Bookmark,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Eye,
  Heart,
  ListVideo,
  Play,
  Send,
  Star,
  Trash2,
  Tv,
} from 'lucide-react'
import api from '../api/client'
import MovieCard from '../components/MovieCard'
import Modal from '../components/Modal'
import Poster from '../components/Poster'
import RatingStars from '../components/RatingStars'
import StarInput from '../components/StarInput'
import VideoPlayer from '../components/VideoPlayer'
import { Spinner } from '../components/Skeletons'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatDate, initials } from '../utils/format'

export default function MovieDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [movie, setMovie] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [trailerOpen, setTrailerOpen] = useState(false)
  // Lecteur vidéo intégré (film / épisode)
  const [player, setPlayer] = useState(null)

  const [rating, setRating] = useState(5)
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [openSeasonIds, setOpenSeasonIds] = useState(() => new Set())
  const initializedMovieId = useRef(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get(`/movies/${id}`)
      setMovie(data.movie)
    } catch {
      toast.error('Film introuvable')
    } finally {
      setLoading(false)
    }
  }, [id, toast])

  const loadReviews = useCallback(async () => {
    try {
      const { data } = await api.get(`/movies/${id}/reviews`)
      setReviews(data.reviews.data ?? [])
    } catch {
      setReviews([])
    }
  }, [id])

  useEffect(() => {
    load()
    loadReviews()
  }, [load, loadReviews])

  useEffect(() => {
    if (movie?.my_review) {
      setRating(movie.my_review.rating)
      setContent(movie.my_review.content || '')
      setEditingReviewId(movie.my_review.id)
    } else {
      setRating(5)
      setContent('')
      setEditingReviewId(null)
    }
  }, [movie])

  // Ouvre la première saison par défaut, une seule fois par série
  useEffect(() => {
    if (movie?.type === 'series' && movie.seasons?.length && initializedMovieId.current !== movie.id) {
      initializedMovieId.current = movie.id
      setOpenSeasonIds(new Set([movie.seasons[0].id]))
    }
  }, [movie])

  const toggleSeason = (id) => {
    setOpenSeasonIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Premier épisode non terminé (ordre saisons → épisodes)
  const continueEpisode = useMemo(() => {
    if (movie?.type !== 'series') return null
    for (const season of movie.seasons || []) {
      for (const ep of season.episodes || []) {
        if (!ep.progress?.completed) return { season, episode: ep }
      }
    }
    return null
  }, [movie])

  // Met à jour localement la progression d'un épisode
  const updateEpisodeProgress = (episodeId, progress) => {
    setMovie((m) => {
      if (m?.type !== 'series') return m
      return {
        ...m,
        seasons: (m.seasons || []).map((s) => ({
          ...s,
          episodes: (s.episodes || []).map((ep) =>
            ep.id === episodeId ? { ...ep, progress } : ep,
          ),
        })),
      }
    })
  }

  // Compte la vue + démarre la progression (seulement si aucun suivi existant,
  // pour ne pas écraser une position déjà sauvegardée)
  const trackEpisode = async (ep) => {
    try {
      await api.post(`/episodes/${ep.id}/watch`)
    } catch {
      /* silencieux : la navigation n'est pas bloquée */
    }
    if (user && !ep.progress) {
      try {
        await api.put(`/episodes/${ep.id}/progress`, { position_seconds: 0, completed: false })
        updateEpisodeProgress(ep.id, { position_seconds: 0, completed: false })
      } catch {
        /* silencieux */
      }
    }
  }

  // Ouvre le lecteur intégré pour un épisode
  const playEpisode = (ep) => {
    trackEpisode(ep)
    const season = (movie.seasons || []).find((s) => s.episodes?.some((e) => e.id === ep.id))
    setPlayer({
      title: `${movie.title} — S${season?.number ?? '?'}E${ep.number} · ${ep.title}`,
      src: ep.link,
      poster: movie.poster_url,
      initialPosition: ep.progress?.completed ? 0 : ep.progress?.position_seconds || 0,
      episode: ep,
    })
  }

  // Ouvre le lecteur intégré pour un film
  const playMovie = () => {
    setPlayer({ title: movie.title, src: movie.link, poster: movie.poster_url })
  }

  // Enregistre la progression pendant la lecture (si connecté)
  const handlePlayerProgress = ({ position_seconds, duration_seconds, completed }) => {
    const ep = player?.episode
    if (!ep || !user) return
    api
      .put(`/episodes/${ep.id}/progress`, { position_seconds, duration_seconds, completed })
      .then(({ data }) => updateEpisodeProgress(ep.id, data.progress))
      .catch(() => {})
  }

  // Marque un épisode comme vu / non vu
  const toggleEpisodeComplete = async (ep) => {
    if (!requireAuth()) return
    const next = !ep.progress?.completed
    try {
      if (next) {
        // Marquer vu : enregistre la progression + compte une vue
        await api.put(`/episodes/${ep.id}/progress`, { position_seconds: 0, completed: true })
        try {
          await api.post(`/episodes/${ep.id}/watch`)
        } catch {
          /* silencieux */
        }
        updateEpisodeProgress(ep.id, { position_seconds: 0, completed: true })
      } else {
        // Remettre à non vu : supprime la progression
        await api.delete(`/episodes/${ep.id}/progress`)
        updateEpisodeProgress(ep.id, null)
      }
      toast.success(next ? `Épisode ${ep.number} marqué comme vu` : `Épisode ${ep.number} remis à non vu`)
    } catch {
      toast.error('Impossible de mettre à jour la progression')
    }
  }

  // « Continuer la série » : lance le prochain épisode ou ouvre sa saison
  const handleContinue = async () => {
    if (!continueEpisode) return
    const ep = continueEpisode.episode
    if (ep.link) {
      playEpisode(ep)
    } else {
      setOpenSeasonIds((prev) => new Set(prev).add(continueEpisode.season.id))
      setTimeout(() => {
        document.getElementById(`episode-${ep.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 80)
    }
  }

  const scrollToEpisodes = (e) => {
    e.preventDefault()
    document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })
  }

  const requireAuth = () => {
    if (!user) {
      toast.info('Connectez-vous pour continuer')
      navigate('/connexion', { state: { from: `/film/${id}` } })
      return false
    }
    return true
  }

  const toggleWatchlist = async () => {
    if (!requireAuth()) return
    try {
      const { data } = await api.post(`/watchlist/${id}/toggle`)
      setMovie((m) => ({ ...m, in_watchlist: data.in_watchlist }))
      toast[data.in_watchlist ? 'success' : 'info'](data.message)
    } catch {
      toast.error('Erreur réseau')
    }
  }

  const toggleFavorite = async () => {
    if (!requireAuth()) return
    try {
      const { data } = await api.post(`/favorites/${id}/toggle`)
      setMovie((m) => ({ ...m, in_favorites: data.in_favorites }))
      toast[data.in_favorites ? 'success' : 'info'](data.message)
    } catch {
      toast.error('Erreur réseau')
    }
  }

  const submitReview = async (e) => {
    e.preventDefault()
    if (!requireAuth()) return
    setSubmitting(true)
    try {
      const { data } = await api.post(`/movies/${id}/reviews`, { rating, content })
      setMovie((m) => ({ ...m, my_review: data.review, rating: data.new_rating }))
      toast.success(data.message)
      setEditingReviewId(data.review.id)
      loadReviews()
    } catch {
      toast.error('Impossible d\'enregistrer votre avis')
    } finally {
      setSubmitting(false)
    }
  }

  const deleteReview = async (reviewId) => {
    if (!window.confirm('Supprimer cet avis ?')) return
    try {
      const { data } = await api.delete(`/reviews/${reviewId}`)
      setMovie((m) => ({ ...m, rating: data.new_rating, my_review: null }))
      toast.success(data.message)
      setEditingReviewId(null)
      setContent('')
      setRating(5)
      loadReviews()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  if (loading) {
    return (
      <div className="center-wrap">
        <Spinner />
        <p>Chargement du film…</p>
      </div>
    )
  }

  if (!movie) {
    return (
      <div className="center-wrap">
        <p>Film introuvable.</p>
        <Link to="/films" className="btn btn-primary">Retour au catalogue</Link>
      </div>
    )
  }

  return (
    <div className="page-enter">
      {/* HERO DETAIL */}
      <section className="detail-hero">
        <div
          className="hero-backdrop"
          style={{ backgroundImage: `url(${movie.poster_url})` }}
        />
        <div className="hero-overlay" />
        <div className="detail-grid">
          <div className="detail-poster">
            <Poster src={movie.poster_url} title={movie.title} imgClassName="detail-poster-img" />
          </div>
          <div className="detail-info">
            <h1>{movie.title}</h1>
            <div className="detail-meta">
              {movie.type === 'series' && (
                <span className="meta-chip">
                  <Tv size={13} /> Série
                </span>
              )}
              <span className="meta-chip">
                <Star size={13} color="var(--warning)" fill="currentColor" />
                {Number(movie.rating).toFixed(1)}/5
              </span>
              <span className="meta-chip">
                <Calendar size={13} /> {movie.year}
              </span>
              {movie.duration && (
                <span className="meta-chip">
                  <Clock size={13} /> {movie.duration} min
                </span>
              )}
              <span className="meta-chip">
                <Eye size={13} /> {movie.views_count.toLocaleString('fr-FR')} vues
              </span>
              {(movie.genres_list || []).map((g) => (
                <Link key={g} to={`/films?genre=${encodeURIComponent(g)}`} className="meta-chip">
                  {g}
                </Link>
              ))}
            </div>
            <p className="detail-desc">{movie.description}</p>

            <div className="detail-actions">
              {movie.type === 'series' && movie.seasons?.length > 0 ? (
                <>
                  {continueEpisode ? (
                    <button className="btn btn-primary btn-lg" onClick={handleContinue}>
                      <Play size={18} fill="currentColor" /> Continuer la série
                    </button>
                  ) : movie.link ? (
                    <button onClick={playMovie} className="btn btn-primary btn-lg">
                      <Play size={18} fill="currentColor" /> Regarder
                    </button>
                  ) : null}
                  <a href="#episodes" className="btn btn-outline btn-lg" onClick={scrollToEpisodes}>
                    <ListVideo size={18} /> Épisodes
                  </a>
                </>
              ) : movie.link ? (
                <button onClick={playMovie} className="btn btn-primary btn-lg">
                  <Play size={18} fill="currentColor" /> Regarder
                </button>
              ) : null}
              {movie.trailer_url && (
                <button className="btn btn-outline btn-lg" onClick={() => setTrailerOpen(true)}>
                  <Play size={18} /> Bande-annonce
                </button>
              )}
              <button
                className={`btn btn-icon btn-icon-lg ${movie.in_watchlist ? 'btn-primary' : 'btn-outline'}`}
                onClick={toggleWatchlist}
                title="Watchlist"
              >
                <Bookmark size={20} fill={movie.in_watchlist ? 'currentColor' : 'none'} />
              </button>
              <button
                className={`btn btn-icon btn-icon-lg ${movie.in_favorites ? 'btn-primary' : 'btn-outline'}`}
                onClick={toggleFavorite}
                title="Favoris"
              >
                <Heart size={20} fill={movie.in_favorites ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="detail-facts">
              {movie.director && (
                <div className="fact">
                  <div className="k">Réalisateur</div>
                  <div className="v">{movie.director}</div>
                </div>
              )}
              {movie.cast && (
                <div className="fact">
                  <div className="k">Distribution</div>
                  <div className="v">{movie.cast}</div>
                </div>
              )}
              {movie.duration && (
                <div className="fact">
                  <div className="k">Durée</div>
                  <div className="v">{movie.duration} minutes</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SAISONS & ÉPISODES (séries) */}
      {movie.type === 'series' && movie.seasons?.length > 0 && (
        <section className="section" id="episodes">
          <div className="section-head">
            <div>
              <h2>Saisons & épisodes</h2>
              <p className="section-sub">
                {movie.seasons.length} saison{movie.seasons.length > 1 ? 's' : ''} ·{' '}
                {movie.episodes_count ?? 0} épisode{(movie.episodes_count ?? 0) > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="episodes-panel">
            {movie.seasons.map((season) => (
              <div key={season.id} className={`season-block ${openSeasonIds.has(season.id) ? 'open' : ''}`}>
                <button className="season-head" onClick={() => toggleSeason(season.id)}>
                  <span className="season-num">S{season.number}</span>
                  <div className="season-title">
                    <strong>{season.title || `Saison ${season.number}`}</strong>
                    <small>{season.episodes?.length ?? 0} épisode(s)</small>
                  </div>
                  <ChevronDown size={18} className="season-chevron" />
                </button>
                {openSeasonIds.has(season.id) && (
                  <div className="episode-list">
                    {season.episodes?.map((ep) => (
                      <div
                        key={ep.id}
                        id={`episode-${ep.id}`}
                        className={`episode-item ${continueEpisode?.episode.id === ep.id ? 'continue' : ''}`}
                      >
                        <span className="episode-num">{ep.number}</span>
                        <div className="episode-info">
                          <strong>{ep.title}</strong>
                          {ep.description && <small>{ep.description}</small>}
                          <span className="episode-duration">{ep.duration ? `${ep.duration} min` : ''}</span>
                        </div>
                        <button
                          className={`episode-check ${ep.progress?.completed ? 'done' : ''}`}
                          onClick={() => toggleEpisodeComplete(ep)}
                          title={ep.progress?.completed ? 'Marquer comme non vu' : 'Marquer comme vu'}
                          aria-label={ep.progress?.completed ? `Épisode ${ep.number} vu` : `Épisode ${ep.number} à voir`}
                        >
                          <Check size={13} />
                        </button>
                        {ep.link ? (
                          <button
                            className={`btn ${ep.progress?.completed ? 'btn-outline' : 'btn-primary'} btn-sm`}
                            onClick={() => playEpisode(ep)}
                          >
                            <Play size={13} fill="currentColor" />
                            {ep.progress?.completed ? 'Revoir' : ep.progress ? 'Continuer' : 'Regarder'}
                          </button>
                        ) : (
                          <span className="btn btn-ghost btn-sm" style={{ opacity: 0.45, pointerEvents: 'none' }}>
                            Bientôt
                          </span>
                        )}
                      </div>
                    ))}
                    {season.episodes?.length === 0 && (
                      <p className="muted" style={{ fontSize: '0.9rem', padding: '0.8rem 1rem' }}>
                        Aucun épisode pour le moment.
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FILMS SIMILAIRES */}
      {movie.similar_movies?.length > 0 && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2>Contenu similaire</h2>
              <p className="section-sub">Dans le même univers</p>
            </div>
          </div>
          <div className="row-scroller">
            {movie.similar_movies.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        </section>
      )}

      {/* AVIS */}
      <section className="section">
        <div className="section-head">
          <div>
            <h2>Avis des spectateurs</h2>
            <p className="section-sub">{movie.reviews_count} avis publiés</p>
          </div>
        </div>

        <div className="review-form">
          {user ? (
            <form onSubmit={submitReview}>
              <div className="flex items-center gap-2 mb-2">
                <strong style={{ fontSize: '0.95rem' }}>
                  {editingReviewId ? 'Modifier votre avis' : 'Votre note'}
                </strong>
                <StarInput value={rating} onChange={setRating} />
                <span className="muted" style={{ fontWeight: 700 }}>{rating}/5</span>
              </div>
              <textarea
                className="textarea"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Partagez votre ressenti sur ce film… (optionnel)"
                maxLength={2000}
              />
              <div className="flex gap-2 mt-2" style={{ justifyContent: 'flex-end' }}>
                {editingReviewId && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => deleteReview(editingReviewId)}
                  >
                    <Trash2 size={15} /> Supprimer
                  </button>
                )}
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  <Send size={15} /> {submitting ? 'Envoi…' : editingReviewId ? 'Mettre à jour' : 'Publier'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-between wrap gap-2">
              <div>
                <strong>Envie de donner votre avis ?</strong>
                <p className="muted" style={{ fontSize: '0.9rem' }}>Connectez-vous pour noter ce film.</p>
              </div>
              <Link to="/connexion" className="btn btn-primary btn-sm">Se connecter</Link>
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="muted text-center" style={{ padding: '2rem 0' }}>
            Aucun avis pour le moment. Soyez le premier à partager le vôtre !
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {reviews.map((r) => (
              <article key={r.id} className="review-item">
                <div className="review-head">
                  <div className="review-user">
                    <span className="review-avatar">
                      {r.user?.avatar_url ? (
                        <img src={r.user.avatar_url} alt={r.user.username} />
                      ) : (
                        initials(r.user?.username)
                      )}
                    </span>
                    <div>
                      <strong>{r.user?.username}</strong>
                      <time>{formatDate(r.created_at)}</time>
                    </div>
                  </div>
                  <RatingStars value={r.rating} />
                </div>
                {r.content && <p className="review-content">{r.content}</p>}
                {user && (user.id === r.user_id || user.role === 'admin') && (
                  <div style={{ marginTop: '0.8rem' }}>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => deleteReview(r.id)}
                    >
                      <Trash2 size={14} /> Supprimer
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* MODAL TRAILER */}
      <Modal
        open={trailerOpen}
        onClose={() => setTrailerOpen(false)}
        title=""
        wide
      >
        {movie.trailer_url && (
          <iframe
            className="trailer-frame"
            src={movie.trailer_url}
            title={`Bande-annonce ${movie.title}`}
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          />
        )}
      </Modal>

      {/* MODAL LECTEUR VIDÉO INTÉGRÉ */}
      <Modal
        open={Boolean(player)}
        onClose={() => setPlayer(null)}
        title={player?.title || ''}
        wide
        className="modal-player"
      >
        {player && (
          <VideoPlayer
            src={player.src}
            title={player.title}
            poster={player.poster}
            initialPosition={player.initialPosition}
            onProgress={handlePlayerProgress}
          />
        )}
      </Modal>
    </div>
  )
}
