import { Eye, Pencil, Play, Trash2 } from 'lucide-react'

/**
 * Liste des épisodes d'une saison dans la fenêtre de gestion admin.
 */
export default function EpisodeList({ season, onEdit, onDelete }) {
  if (!season.episodes?.length) {
    return (
      <p className="muted" style={{ fontSize: '0.85rem', padding: '0.6rem 0.9rem' }}>
        Aucun épisode — cliquez sur « + Épisode ».
      </p>
    )
  }

  return (
    <div className="episode-list">
      {season.episodes.map((ep) => (
        <div key={ep.id} className="episode-item">
          <span className="episode-num">{ep.number}</span>
          <div className="episode-info">
            <strong>{ep.title}</strong>
            {ep.description && <small>{ep.description}</small>}
            <span className="episode-meta">
              {ep.duration && <span className="episode-duration">{ep.duration} min</span>}
              <span className="episode-duration"><Eye size={11} /> {ep.views_count}</span>
            </span>
          </div>
          {ep.link && (
            <a href={ep.link} target="_blank" rel="noreferrer" className="icon-btn edit" title="Ouvrir le lien">
              <Play size={13} />
            </a>
          )}
          <button className="icon-btn edit" onClick={() => onEdit(ep)} title="Modifier l'épisode">
            <Pencil size={13} />
          </button>
          <button className="icon-btn del" onClick={() => onDelete(ep)} title="Supprimer l'épisode">
            <Trash2 size={13} />
          </button>
        </div>
      ))}
    </div>
  )
}
