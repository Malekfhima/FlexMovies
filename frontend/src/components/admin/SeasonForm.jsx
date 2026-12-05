import { useState } from 'react'

/**
 * Formulaire de saison (ajout / modification).
 * initial = { number, title } — le parent remonte le composant (key) pour
 * réinitialiser l'état à chaque ouverture.
 */
export default function SeasonForm({ initial, saving, onSubmit }) {
  const [number, setNumber] = useState(initial?.number ?? 1)
  const [title, setTitle] = useState(initial?.title ?? '')

  const handleSubmit = (e) => {
    e.preventDefault()
    onSubmit({ number, title })
  }

  return (
    <form id="season-form" onSubmit={handleSubmit} className="movie-form">
      <div className="form-grid form-grid-2">
        <div className="field">
          <label>Numéro <span className="req">*</span></label>
          <input
            type="number"
            className="input"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            min={1}
            max={100}
            required
          />
        </div>
        <div className="field">
          <label>Titre (optionnel)</label>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex : La descente"
          />
        </div>
      </div>
      {saving && <div className="muted" style={{ textAlign: 'center', padding: '0.4rem' }}>Enregistrement…</div>}
    </form>
  )
}
