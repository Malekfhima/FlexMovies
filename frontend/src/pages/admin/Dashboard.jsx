import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Bookmark,
  Clapperboard,
  Eye,
  Heart,
  ListVideo,
  MessageSquare,
  Plus,
  Star,
  TrendingUp,
  Tv,
  UserPlus,
  Users,
} from 'lucide-react'
import { fetchStats } from '../../api/admin'
import Poster from '../../components/Poster'
import { Spinner } from '../../components/Skeletons'
import { formatDateTime, formatNumber } from '../../utils/format'

export default function Dashboard() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    fetchStats().then(({ data }) => setStats(data.stats)).catch(() => {})
  }, [])

  if (!stats) {
    return (
      <div className="center-wrap">
        <Spinner />
        <p>Chargement des statistiques…</p>
      </div>
    )
  }

  const kpis = [
    { label: 'Utilisateurs', value: stats.total_users, icon: Users, tone: 'red', trend: `+${stats.new_users_30d} ce mois`, trendIcon: UserPlus, to: '/admin/utilisateurs' },
    { label: 'Films', value: stats.total_movies, icon: Clapperboard, tone: 'violet', trend: `+${stats.new_movies_30d} ce mois`, trendIcon: TrendingUp, to: '/admin/films' },
    { label: 'Séries', value: stats.total_series ?? 0, icon: Tv, tone: 'blue', trend: `${stats.total_episodes ?? 0} épisodes`, trendIcon: ListVideo, to: '/admin/series' },
    { label: 'Avis publiés', value: stats.total_reviews, icon: MessageSquare, tone: 'blue', trend: 'sur la plateforme', trendIcon: TrendingUp, neutral: true },
    { label: 'Note moyenne', value: stats.avg_rating ? `${stats.avg_rating}/5` : '—', icon: Star, tone: 'amber', trend: 'sur les avis', trendIcon: TrendingUp, neutral: true },
    { label: 'Vues totales', value: formatNumber(stats.total_views), icon: Eye, tone: 'green', trend: 'accumulées', trendIcon: Eye, neutral: true },
    { label: 'Watchlists', value: stats.total_watchlist, icon: Bookmark, tone: 'pink', trend: `${stats.total_favorites} favoris`, trendIcon: Heart, neutral: true },
  ]

  return (
    <div className="page-enter">
      <div className="admin-topbar">
        <div>
          <div className="crumb">Vue générale</div>
          <h1>Tableau de bord</h1>
          <p className="sub">Vue d'ensemble de votre plateforme en temps réel</p>
        </div>
        <Link to="/admin/films" className="btn btn-primary btn-admin-cta">
          <Clapperboard size={17} /> Gérer les films
        </Link>
      </div>

      <div className="admin-kpis">
        {kpis.map((k) => {
          const card = (
            <div className={`admin-kpi kpi-${k.tone}`}>
              <div className="kpi-top">
                <span className={`icon-tile ${k.tone}`}>
                  <k.icon size={20} />
                </span>
                <ArrowUpRight size={16} color="var(--text-3)" />
              </div>
              <div className="kpi-value">{k.value}</div>
              <div className="kpi-label">{k.label}</div>
              <span className={`trend-chip ${k.neutral ? 'neutral' : ''}`}>
                <k.trendIcon size={11} /> {k.trend}
              </span>
            </div>
          )
          return k.to ? (
            <Link key={k.label} to={k.to} className="kpi-link">
              {card}
            </Link>
          ) : (
            <div key={k.label}>{card}</div>
          )
        })}
      </div>

      <div className="admin-cols-2">
        {/* Top films */}
        <div className="panel">
          <h3 className="panel-title">
            <Star size={16} color="var(--warning)" /> Top 5 des mieux notés
            <span className="count-pill">classement</span>
          </h3>
          <div className="top-movies">
            {stats.top_movies.map((m, i) => (
              <Link to={`/film/${m.id}`} key={m.id} className="top-movie">
                <span className="rank">{i + 1}</span>
                <Poster src={m.poster_url} title={m.title} />
                <div className="info">
                  <strong>{m.title}</strong>
                  <small>
                    {m.year} · {formatNumber(m.views_count)} vues
                  </small>
                </div>
                <span className="rate">
                  <Star size={14} fill="currentColor" />
                  {Number(m.rating).toFixed(1)}
                </span>
                <div className="rate-bar">
                  <span style={{ width: `${(Number(m.rating) / 5) * 100}%` }} />
                </div>
              </Link>
            ))}
            {stats.top_movies.length === 0 && (
              <div className="empty-cta">
                <p className="muted">Aucun film pour le moment.</p>
                <Link to="/admin/films" className="btn btn-primary btn-admin-cta">
                  <Plus size={16} /> Ajouter votre premier film
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Activité */}
        <div className="panel">
          <h3 className="panel-title">
            <UserPlus size={16} color="var(--accent-2)" /> Derniers inscrits
            <span className="count-pill">{stats.recent_users.length}</span>
          </h3>
          <div className="feed">
            {stats.recent_users.map((u, i) => (
              <div key={u.id} className="feed-item">
                <span className="dot" style={{ color: i === 0 ? 'var(--success)' : 'var(--text-3)', background: 'currentColor' }} />
                <div className="feed-body">
                  <strong>{u.username}</strong>
                  <small>{formatDateTime(u.created_at)}</small>
                </div>
                <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                  {u.role}
                </span>
              </div>
            ))}
            {stats.recent_users.length === 0 && (
              <p className="muted text-center" style={{ padding: '1rem 0' }}>Aucun inscrit</p>
            )}
          </div>

          <h3 className="panel-title" style={{ marginTop: '1.3rem' }}>
            <MessageSquare size={16} color="var(--primary-2)" /> Derniers avis
            <span className="count-pill">{stats.recent_reviews.length}</span>
          </h3>
          <div className="feed">
            {stats.recent_reviews.map((r) => (
              <div key={r.id} className="feed-item">
                <span className="dot" style={{ color: 'var(--warning)', background: 'currentColor' }} />
                <div className="feed-body">
                  <strong>
                    {r.user?.username || 'Utilisateur'}
                    <span className="muted" style={{ fontWeight: 400 }}> sur {r.movie?.title}</span>
                  </strong>
                  <small>
                    {formatDateTime(r.created_at)} · {r.rating}/5
                  </small>
                </div>
                <Star size={15} color="var(--warning)" fill="currentColor" />
              </div>
            ))}
            {stats.recent_reviews.length === 0 && (
              <p className="muted text-center" style={{ padding: '1rem 0' }}>Aucun avis</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
