import { useEffect, useMemo, useState } from 'react'
import { ImagePlus, Star, Tv, Upload } from 'lucide-react'

const EMPTY_SERIES = {
  title: '',
  description: '',
  year: new Date().getFullYear(),
  genre: '',
  director: '',
  cast: '',
  trailer_url: '',
  featured: false,
  poster_url: '',
}

/**
 * Formulaire de création / modification d'une série.
 * Gère tout son état interne (fiche, affiche, épisodes rapides) et remet
 * les données au parent via onSubmit(fd, quickCount).
 */
export default function SeriesForm({
  editingSeries,
  editSeasons,
  editSeasonId,
  isEditingWithEpisodes,
  onEditSeasonChange,
  saving,
  onSubmit,
}) {
  const [seriesForm, setSeriesForm] = useState(() =>
    editingSeries
      ? {
          title: editingSeries.title,
          description: editingSeries.description,
          year: editingSeries.year,
          genre: editingSeries.genre || '',
          director: editingSeries.director || '',
          cast: editingSeries.cast || '',
          trailer_url: editingSeries.trailer_url || '',
          featured: editingSeries.featured,
          poster_url: '',
        }
      : { ...EMPTY_SERIES },
  )
  const [posterFile, setPosterFile] = useState(null)

  // Création rapide d'épisodes (nb + liens externes)
  const [episodesCount, setEpisodesCount] = useState(0)
  const [quickEpisodes, setQuickEpisodes] = useState([])

  const setSeriesField = (key) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setSeriesForm((f) => ({ ...f, [key]: value }))
  }

  const posterPreview = useMemo(() => {
    if (posterFile) return URL.createObjectURL(posterFile)
    return seriesForm.poster_url || editingSeries?.poster_url || null
  }, [posterFile, seriesForm.poster_url, editingSeries?.poster_url])

  useEffect(() => {
    return () => {
      if (posterPreview?.startsWith('blob:')) URL.revokeObjectURL(posterPreview)
    }
  }, [posterPreview])

  // Numéro de départ pour l'ajout d'épisodes (suite de la saison cible)
  const nextQuickEpisodeNumber = () => {
    if (!isEditingWithEpisodes) return 1
    const season = editSeasons.find((s) => s.id === editSeasonId)
    return (season?.episodes || []).reduce((m, e) => Math.max(m, Number(e.number) || 0), 0) + 1
  }

  const handleEpisodesCountChange = (e) => {
    const n = Math.min(1000, Math.max(0, Math.floor(Number(e.target.value) || 0)))
    const base = nextQuickEpisodeNumber()
    setEpisodesCount(n)
    setQuickEpisodes((prev) =>
      Array.from({ length: n }, (_, i) => ({
        number: base + i,
        title: i < prev.length ? prev[i].title : '',
        link: i < prev.length ? prev[i].link : '',
        duration: i < prev.length ? prev[i].duration : '',
        thumbnail_url: i < prev.length ? prev[i].thumbnail_url : '',
      })),
    )
  }

  const handleQuickEpisodeField = (field) => (idx) => (e) => {
    setQuickEpisodes((prev) => prev.map((ep, i) => (i === idx ? { ...ep, [field]: e.target.value } : ep)))
  }

  const handleSeasonChange = (e) => {
    const id = Number(e.target.value)
    setEpisodesCount(0)
    setQuickEpisodes([])
    onEditSeasonChange(id)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const fd = new FormData()
    Object.entries(seriesForm).forEach(([k, v]) => {
      if (v !== '' && v !== false && v !== null) fd.append(k, String(v))
    })
    fd.set('type', 'series')
    if (seriesForm.featured) fd.set('featured', '1')
    if (posterFile) fd.append('poster', posterFile)
    if (isEditingWithEpisodes && editSeasonId) fd.append('season_id', String(editSeasonId))

    const episodesToCreate = quickEpisodes.slice(0, episodesCount)
    episodesToCreate.forEach((ep, i) => {
      fd.append(`episodes[${i}][number]`, String(ep.number))
      if (ep.title) fd.append(`episodes[${i}][title]`, ep.title)
      if (ep.link) fd.append(`episodes[${i}][link]`, ep.link)
      if (ep.duration) fd.append(`episodes[${i}][duration]`, ep.duration)
      if (ep.thumbnail_url) fd.append(`episodes[${i}][thumbnail_url]`, ep.thumbnail_url)
    })

    onSubmit(fd, episodesToCreate.length)
  }

  return (
    <form id="series-form" onSubmit={handleSubmit} className="movie-form">
      <div className="form-hero">
        <span className="form-hero-ico">
          <Tv size={20} />
        </span>
        <div>
          <strong>{editingSeries ? 'Modification de la série' : 'Nouvelle série au catalogue'}</strong>
          <small>
            {editingSeries
              ? `Vous modifiez « ${editingSeries.title} » — les changements seront visibles immédiatement.`
              : 'Renseignez les informations essentielles, puis indiquez le nombre d\'épisodes et leurs liens de lecture : la saison 1 sera créée automatiquement.'}
          </small>
        </div>
      </div>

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
              <input className="input" value={seriesForm.title} onChange={setSeriesField('title')} placeholder="Ex : Stranger Things" required />
            </div>
            <div className="field">
              <label>Description <span className="req">*</span></label>
              <textarea className="textarea" value={seriesForm.description} onChange={setSeriesField('description')} placeholder="Résumé de la série…" required />
            </div>
          </div>
        </div>
      </div>

      <div className="form-section">
        <h4 className="form-section-title"><span>2</span> Fiche technique</h4>
        <div className="form-grid form-grid-3">
          <div className="field">
            <label>Année <span className="req">*</span></label>
            <input type="number" className="input" value={seriesForm.year} onChange={setSeriesField('year')} min={1900} max={new Date().getFullYear() + 1} required />
          </div>
          <div className="field">
            <label>Genres</label>
            <input className="input" value={seriesForm.genre} onChange={setSeriesField('genre')} placeholder="Drame, Fantastique" />
          </div>
          <div className="field">
            <label>Réalisateur / Créateur</label>
            <input className="input" value={seriesForm.director} onChange={setSeriesField('director')} placeholder="Les Duffer Brothers" />
          </div>
        </div>
        <div className="field">
          <label>Distribution</label>
          <input className="input" value={seriesForm.cast} onChange={setSeriesField('cast')} placeholder="Millie Bobby Brown, …" />
        </div>
      </div>

      <div className="form-section">
        <h4 className="form-section-title"><span>3</span> Médias</h4>
        <div className="field">
          <label>Bande-annonce (embed YouTube)</label>
          <input className="input" value={seriesForm.trailer_url} onChange={setSeriesField('trailer_url')} placeholder="https://www.youtube.com/embed/…" />
        </div>
        <div className="field">
          <label>Ou URL d'affiche distante</label>
          <input className="input" value={seriesForm.poster_url} onChange={setSeriesField('poster_url')} placeholder="https://…" />
        </div>
      </div>

      <div className="form-section">
        <h4 className="form-section-title"><span>4</span> {isEditingWithEpisodes ? 'Ajouter des épisodes' : 'Épisodes de la saison 1'}</h4>
        {isEditingWithEpisodes && (
          <div className="field">
            <label>Saison cible</label>
            <select className="select" value={editSeasonId ?? ''} onChange={handleSeasonChange}>
              {editSeasons.map((s) => (
                <option key={s.id} value={s.id}>
                  Saison {s.number}{s.title ? ` — ${s.title}` : ''} ({s.episodes?.length ?? 0} épisode{s.episodes?.length > 1 ? 's' : ''})
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="field">
          <label>{isEditingWithEpisodes ? "Nombre d'épisodes à ajouter" : "Nombre d'épisodes"}</label>
          <input
            type="number"
            className="input"
            value={episodesCount || ''}
            onChange={handleEpisodesCountChange}
            min={0}
            max={1000}
            placeholder="Ex : 8"
            disabled={isEditingWithEpisodes && !editSeasonId}
          />
        </div>
        {episodesCount > 0 && (
          <div className="quick-episodes">
            {quickEpisodes.map((ep, i) => (
              <div key={ep.number} className="quick-episode">
                <span className="quick-episode-num">Ép. {ep.number}</span>
                <div className="quick-episode-fields">
                  <input
                    className="input"
                    value={ep.title}
                    onChange={handleQuickEpisodeField('title')(i)}
                    placeholder="Titre de l'épisode (ex : Le chapitre un)"
                  />
                  <input
                    className="input"
                    value={ep.link}
                    onChange={handleQuickEpisodeField('link')(i)}
                    placeholder="Lien externe de lecture (https://…)"
                  />
                  <div className="quick-episode-extra">
                    <input
                      className="input"
                      value={ep.duration}
                      onChange={handleQuickEpisodeField('duration')(i)}
                      placeholder="Durée (min)"
                    />
                    <input
                      className="input"
                      value={ep.thumbnail_url}
                      onChange={handleQuickEpisodeField('thumbnail_url')(i)}
                      placeholder="URL de la vignette (https://…)"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="muted" style={{ fontSize: '0.8rem' }}>
          {isEditingWithEpisodes
            ? 'Les épisodes renseignés seront ajoutés à la fin de la saison sélectionnée.'
            : `La saison 1 et ses ${episodesCount > 0 ? `${episodesCount} épisode${episodesCount > 1 ? 's' : ''}` : '… épisodes'} seront créés automatiquement à l'enregistrement. Vous pourrez ensuite gérer les saisons et épisodes depuis la liste.`}
        </p>
      </div>

      <label className="featured-toggle">
        <input type="checkbox" checked={seriesForm.featured} onChange={setSeriesField('featured')} />
        <span className="featured-box"><Star size={13} /></span>
        <span>
          <strong>Mettre à la une</strong>
          <small>La série sera mise en avant sur la page d'accueil</small>
        </span>
      </label>

      {saving && <div className="muted" style={{ textAlign: 'center', padding: '0.4rem' }}>Enregistrement…</div>}
    </form>
  )
}
