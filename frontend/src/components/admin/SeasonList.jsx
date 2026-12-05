import { Pencil, Plus, Trash2 } from 'lucide-react'
import Poster from '../Poster'
import EpisodeList from './EpisodeList'

/**
 * Panneau de gestion des saisons & épisodes d'une série (modal admin).
 */
export default function SeasonList({
  managing,
  onAddSeason,
  onEditSeason,
  onDeleteSeason,
  onAddEpisode,
  onEditEpisode,
  onDeleteEpisode,
}) {
  return (
    <div className="series-manager">
      <div className="series-manager-head">
        <Poster src={managing.poster_url} title={managing.title} imgClassName="sm-poster" />
        <div className="sm-meta">
          <strong>{managing.title}</strong>
          <small>
            {managing.year} · {managing.seasons?.length ?? 0} saison(s) ·{' '}
            {(managing.seasons || []).reduce((n, s) => n + (s.episodes?.length || 0), 0)} épisode(s)
          </small>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onAddSeason}>
          <Plus size={14} /> Ajouter une saison
        </button>
      </div>

      {managing.seasons?.length === 0 && (
        <p className="muted text-center" style={{ padding: '1.5rem 0' }}>
          Aucune saison pour le moment. Ajoutez la saison 1 pour commencer.
        </p>
      )}

      {managing.seasons?.map((season) => (
        <div key={season.id} className="season-block">
          <div className="season-head">
            <span className="season-num">S{season.number}</span>
            <div className="season-title">
              <strong>{season.title || `Saison ${season.number}`}</strong>
              <small>{season.episodes?.length ?? 0} épisode(s)</small>
            </div>
            <button className="btn btn-outline btn-sm" onClick={() => onAddEpisode(season)}>
              <Plus size={13} /> Épisode
            </button>
            <button className="icon-btn edit" onClick={() => onEditSeason(season)} title="Modifier la saison">
              <Pencil size={13} />
            </button>
            <button className="icon-btn del" onClick={() => onDeleteSeason(season)} title="Supprimer la saison">
              <Trash2 size={13} />
            </button>
          </div>
          <EpisodeList season={season} onEdit={onEditEpisode} onDelete={onDeleteEpisode} />
        </div>
      ))}
    </div>
  )
}
