import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3, Clapperboard, Film, MessageSquare, Star, Users } from 'lucide-react'
import { fetchAnalytics } from '../../api/admin'
import { Spinner } from '../../components/Skeletons'

const PIE_COLORS = ['#e50914', '#8b5cf6', '#6366f1', '#f5b301', '#2dd47e', '#ff4d6a', '#22d3ee']

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div
      style={{
        background: 'rgba(20,20,30,0.97)',
        border: '1px solid rgba(255,255,255,0.14)',
        borderRadius: 12,
        padding: '0.6rem 0.9rem',
        boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        fontSize: 13,
      }}
    >
      <div style={{ color: '#a6a6bc', fontSize: 12, marginBottom: 4 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 9, height: 9, borderRadius: 3, background: p.color || p.payload?.fill }} />
          <span style={{ color: '#f4f4f7', fontWeight: 600 }}>{p.value}</span>
          <span style={{ color: '#6f6f87' }}>{p.name}</span>
        </div>
      ))}
    </div>
  )
}

export default function Analytics() {
  const [data, setData] = useState(null)

  useEffect(() => {
    fetchAnalytics().then(({ data }) => setData(data.analytics)).catch(() => {})
  }, [])

  if (!data) {
    return (
      <div className="center-wrap">
        <Spinner />
        <p>Chargement des graphiques…</p>
      </div>
    )
  }

  const ratings = (data.ratings_distribution || []).map((r) => ({
    name: `${r.rating}★`,
    value: Number(r.count),
  }))
  const totalRatings = ratings.reduce((a, b) => a + b.value, 0)

  const genres = (data.movies_by_genre || []).map((g) => ({
    name: (g.genre || 'Sans genre').split(',')[0].trim(),
    value: Number(g.count),
  }))

  const usersByMonth = (data.users_by_month || []).map((u) => ({
    name: u.month,
    Inscriptions: Number(u.count),
  }))

  const moviesByYear = (data.movies_by_year || []).map((m) => ({
    name: String(m.year),
    Films: Number(m.count),
  }))

  const kpis = [
    { label: 'Avis analysés', value: totalRatings, icon: MessageSquare, tone: 'red' },
    { label: 'Genres représentés', value: genres.length, icon: Film, tone: 'violet' },
    { label: 'Mois d\'activité', value: usersByMonth.length, icon: Users, tone: 'green' },
    { label: 'Années couvertes', value: moviesByYear.length, icon: Clapperboard, tone: 'amber' },
  ]

  return (
    <div className="page-enter">
      <div className="admin-topbar">
        <div>
          <div className="crumb">Analyse</div>
          <h1>Statistiques avancées</h1>
          <p className="sub">Distribution des notes, genres et tendances</p>
        </div>
      </div>

      <div className="kpi-strip">
        {kpis.map((k) => (
          <div key={k.label} className={`admin-kpi kpi-${k.tone}`}>
            <div className="kpi-top">
              <span className={`icon-tile ${k.tone}`}>
                <k.icon size={20} />
              </span>
              <BarChart3 size={16} color="var(--text-3)" />
            </div>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-label">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="chart-grid">
        <div className="panel">
          <h3 className="panel-title">
            <Star size={16} color="var(--warning)" /> Distribution des notes (1–5)
            <span className="count-pill">{totalRatings} avis</span>
          </h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ratings} barSize={38}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#6f6f87" tick={{ fill: '#6f6f87', fontSize: 13 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#6f6f87" tick={{ fill: '#6f6f87', fontSize: 13 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="value" name="Avis" radius={[8, 8, 0, 0]}>
                  {ratings.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <h3 className="panel-title">
            <Film size={16} color="var(--accent-2)" /> Films par genre
          </h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={genres} dataKey="value" nameKey="name" innerRadius={58} outerRadius={95} paddingAngle={3} stroke="none">
                  {genres.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ color: '#a6a6bc', fontSize: 12 }} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <h3 className="panel-title">
            <Users size={16} color="var(--success)" /> Nouveaux inscrits par mois
          </h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={usersByMonth}>
                <defs>
                  <linearGradient id="gUsers" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#6f6f87" tick={{ fill: '#6f6f87', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#6f6f87" tick={{ fill: '#6f6f87', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="Inscriptions" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#gUsers)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <h3 className="panel-title">
            <Clapperboard size={16} color="var(--primary-2)" /> Films par année de sortie
          </h3>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={moviesByYear} barSize={30}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#6f6f87" tick={{ fill: '#6f6f87', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis stroke="#6f6f87" tick={{ fill: '#6f6f87', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="Films" fill="#e50914" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
