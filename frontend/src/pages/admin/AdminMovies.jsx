import { useEffect, useMemo, useState } from 'react'
import { Clapperboard, Film, ImagePlus, Pencil, Plus, Search, Star, Trash2, Upload } from 'lucide-react'
import { createMovie, deleteMovie, fetchMovies, updateMovie } from '../../api/admin'
import Modal from '../../components/Modal'
import Poster from '../../components/Poster'
import { Spinner } from '../../components/Skeletons'
import { useToast } from '../../context/ToastContext'
import { formatNumber } from '../../utils/format'

const EMPTY = {
  title: '',
  description: '',
  year: new Date().getFullYear(),
  genre: '',
  duration: '',
  director: '',
  cast: '',
  link: '',
  trailer_url: '',
  featured: false,
  poster_url: '',
}

export default function AdminMovies() {
  const [movies, setMovies] = useState(null)
  const [q, setQ] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [posterFile, setPosterFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const load = async () => {
    try {
      const { data } = await fetchMovies({ per_page: 100, sort: 'latest' })
      setMovies(data.movies.data)
    } catch {
      setMovies([])
    }
  }

  useEffect(() => {
    load()
  }, [])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setPosterFile(null)
    setModalOpen(true)
  }

  const openEdit = (m) => {
    setEditing(m)
    setForm({
      title: m.title,
      description: m.description,
      year: m.year,
      genre: m.genre || '',
      duration: m.duration || '',
      director: m.director || '',
      cast: m.cast || '',
      link: m.link || '',
      trailer_url: m.trailer_url || '',
      featured: m.featured,
      poster_url: '',
    })
    setPosterFile(null)
    setModalOpen(true)
  }

  const set = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [key]: value }))
  }

  const posterPreview = useMemo(() => {
    if (posterFile) return URL.createObjectURL(posterFile)
    return form.poster_url || editing?.poster_url || null
  }, [posterFile, form.poster_url, editing?.poster_url])

  // Libère l'URL objet quand on change de fichier ou ferme le modal
  useEffect(() => {
    return () => {
      if (posterPreview?.startsWith('blob:')) URL.revokeObjectURL(posterPreview)
    }
  }, [posterPreview])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== false && v !== null) fd.append(k, String(v))
      })
      if (form.featured) fd.set('featured', '1')
      if (posterFile) fd.append('poster', posterFile)
      if (editing) {
        const { data } = await updateMovie(editing.id, fd)
        toast.success(data.message)
      } else {
        const { data } = await createMovie(fd)
        toast.success(data.message)
      }
      setModalOpen(false)
      load()
    } catch (err) {
      const errors = err.response?.data?.errors
      const msg = errors ? Object.values(errors)[0]?.[0] : 'Erreur lors de l\'enregistrement'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (m) => {
    if (!window.confirm(`Supprimer définitivement « ${m.title} » ?`)) return
    try {
      const { data } = await deleteMovie(m.id)
      toast.success(data.message)
      load()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  const filtered = (movies || []).filter((m) =>
    m.title.toLowerCase().includes(q.toLowerCase()),
  )

  return (
    <div className="page-enter">
      <div className="admin-topbar">
        <div>
          <div className="crumb">Gestion</div>
          <h1>Films</h1>
          <p className="sub">Catalogue complet : {movies?.length ?? 0} film(s)</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={15} /> Ajouter un film
        </button>
      </div>

      <div className="filter-bar" style={{ marginBottom: '1.4rem' }}>
        <div className="select-wrap" style={{ flex: 1, maxWidth: 360 }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher un film par titre…"
            style={{ width: '100%', paddingRight: '2.4rem' }}
          />
          <Search size={15} style={{ position: 'absolute', right: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
        </div>
        <span className="count-cell">
          <Film size={13} /> {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
        </span>
      </div>

      {movies === null ? (
        <Spinner />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Affiche</th>
                <th>Titre</th>
                <th>Année</th>
                <th>Genre</th>
                <th>Note</th>
                <th>Vues</th>
                <th>À la une</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td><Poster src={m.poster_url} title={m.title} className="table-poster" /></td>
                  <td>
                    <div className="cell-main">
                      <div>
                        <strong>{m.title}</strong>
                        <small>{m.director || '—'}</small>
                      </div>
                    </div>
                  </td>
                  <td>{m.year}</td>
                  <td>
                    <span className="count-cell" style={{ background: 'none', border: 'none', padding: 0 }}>
                      {m.genre || '—'}
                    </span>
                  </td>
                  <td>
                    <span className="flex items-center gap-1" style={{ color: 'var(--warning)', fontWeight: 700 }}>
                      <Star size={13} fill="currentColor" />
                      {Number(m.rating).toFixed(1)}
                    </span>
                  </td>
                  <td className="muted">{formatNumber(m.views_count)}</td>
                  <td>
                    {m.featured ? (
                      <span className="badge badge-ok"><Star size={11} /> À la une</span>
                    ) : (
                      <span className="badge badge-off">Standard</span>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button className="icon-btn edit" onClick={() => openEdit(m)} title="Modifier">
                        <Pencil size={14} />
                      </button>
                      <button className="icon-btn del" onClick={() => handleDelete(m)} title="Supprimer">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center muted" style={{ padding: '2.5rem' }}>
                    <Clapperboard size={28} style={{ margin: '0 auto 0.6rem' }} />
                    Aucun film trouvé. Cliquez sur « Ajouter un film » pour commencer.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Modifier : ${editing.title}` : 'Ajouter un film'}
        className="modal-admin"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setModalOpen(false)}>Annuler</button>
            <button className="btn btn-primary" form="movie-form" type="submit" disabled={saving}>
              {saving ? 'Enregistrement…' : editing ? 'Enregistrer' : 'Ajouter le film'}
            </button>
          </>
        }
      >
        <form id="movie-form" onSubmit={handleSubmit} className="movie-form">
          {/* Bandeau d'en-tête */}
          <div className="form-hero">
            <span className="form-hero-ico">
              <Clapperboard size={20} />
            </span>
            <div>
              <strong>{editing ? 'Modification du film' : 'Nouveau film au catalogue'}</strong>
              <small>
                {editing
                  ? `Vous modifiez « ${editing.title} » — les changements seront visibles immédiatement.`
                  : 'Renseignez les informations essentielles. Les champs marqués * sont obligatoires.'}
              </small>
            </div>
          </div>

          {/* Section 1 : informations principales */}
          <div className="form-section">
            <h4 className="form-section-title"><span>1</span> Informations principales</h4>
            <div className="form-main-row">
              <div className="poster-upload">
                <div className={`poster-preview ${posterPreview ? 'has-img' : ''}`}>
                  {posterPreview ? (
                    <img src={posterPreview} alt="Aperçu du poster" />
                  ) : (
                    <>
                      <ImagePlus size={24} />
                      <span>Aperçu du poster</span>
                    </>
                  )}
                </div>
                <label className="poster-btn">
                  <Upload size={13} /> Choisir une affiche
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => setPosterFile(e.target.files?.[0] || null)}
                  />
                </label>
                <small className="poster-hint">PNG, JPG ou WebP — ratio 2:3 recommandé</small>
              </div>

              <div className="form-fields">
                <div className="field">
                  <label>Titre <span className="req">*</span></label>
                  <input className="input" value={form.title} onChange={set('title')} placeholder="Ex : Inception" required />
                </div>
                <div className="field">
                  <label>Description <span className="req">*</span></label>
                  <textarea className="textarea" value={form.description} onChange={set('description')} placeholder="Résumé du film…" required />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2 : fiche technique */}
          <div className="form-section">
            <h4 className="form-section-title"><span>2</span> Fiche technique</h4>
            <div className="form-grid form-grid-3">
              <div className="field">
                <label>Année <span className="req">*</span></label>
                <input type="number" className="input" value={form.year} onChange={set('year')} min={1900} max={new Date().getFullYear() + 1} required />
              </div>
              <div className="field">
                <label>Durée (min)</label>
                <input className="input" value={form.duration} onChange={set('duration')} placeholder="148" />
              </div>
              <div className="field">
                <label>Genres</label>
                <input className="input" value={form.genre} onChange={set('genre')} placeholder="Action, Thriller" />
              </div>
            </div>
            <div className="form-grid form-grid-2">
              <div className="field">
                <label>Réalisateur</label>
                <input className="input" value={form.director} onChange={set('director')} placeholder="Christopher Nolan" />
              </div>
              <div className="field">
                <label>Distribution</label>
                <input className="input" value={form.cast} onChange={set('cast')} placeholder="Leonardo DiCaprio, …" />
              </div>
            </div>
          </div>

          {/* Section 3 : médias */}
          <div className="form-section">
            <h4 className="form-section-title"><span>3</span> Médias & diffusion</h4>
            <div className="field">
              <label>Lien de lecture</label>
              <input className="input" value={form.link} onChange={set('link')} placeholder="https://…" />
            </div>
            <div className="field">
              <label>Bande-annonce (embed YouTube)</label>
              <input className="input" value={form.trailer_url} onChange={set('trailer_url')} placeholder="https://www.youtube.com/embed/…" />
            </div>
            <div className="field">
              <label>Ou URL d'affiche distante</label>
              <input className="input" value={form.poster_url} onChange={set('poster_url')} placeholder="https://…" />
            </div>
          </div>

          {/* Option à la une */}
          <label className="featured-toggle">
            <input type="checkbox" checked={form.featured} onChange={set('featured')} />
            <span className="featured-box"><Star size={13} /></span>
            <span>
              <strong>Mettre à la une</strong>
              <small>Le film sera mis en avant sur la page d'accueil</small>
            </span>
          </label>
        </form>
      </Modal>
    </div>
  )
}
