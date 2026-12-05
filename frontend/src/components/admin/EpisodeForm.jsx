import { useState } from 'react'

/**
 * Formulaire d'épisode (ajout / modification).
 * initial = { number, title, description, duration, link, thumbnail_url }
 */
export default function EpisodeForm({ initial, saving, onSubmit }) {
  const [number, setNumber] = useState(initial?.number ?? 1)
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [duration, setDuration] = useState(initial?.duration ?? '')
  const [link, setLink] = useState(initial?.link ?? '')
  const [thumbnailUrl, setThumbnailUrl] = useState(initial?.thumbnail_url ?? '')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({ number, title, description, duration, link, thumbnail_url: thumbnailUrl })
  }

  return (
    <form id="episode-form" onSubmit={handleSubmit} className="movie-form">
      <div className="form-grid form-grid-2">
        <div className="field">
          <label>Numéro <span className="req">*</span></label>
          <input
            type="number"
            className="input"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            min={1}
            max={1000}
            required
          />
        </div>
        <div className="field">
          <label>Durée (min)</label>
          <input
            className="input"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="48"
          />
        </div>
      </div>
      <div className="field">
        <label>Titre <span className="req">*</span></label>
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex : Le chapitre un"
          required
        />
      </div>
      <div className="field">
        <label>Description</label>
        <textarea
          className="textarea"
          style={{ minHeight: 80 }}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Résumé de l'épisode…"
        />
      </div>
      <div className="field">
        <label>Lien de lecture</label>
        <input
          className="input"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://…"
        />
      </div>
      <div className="field">
        <label>URL de vignette (optionnel)</label>
        <input
          className="input"
          value={thumbnailUrl}
          onChange={(e) => setThumbnailUrl(e.target.value)}
          placeholder="https://…"
        />
      </div>
      {saving && <div className="muted" style={{ textAlign: 'center', padding: '0.4rem' }}>Enregistrement…</div>}
    </form>
  )
}
