import { useState } from 'react'
import { Layers, ListVideo, Pencil, Plus, Search, Star, Trash2, Tv } from 'lucide-react'
import {
  createEpisode,
  createMovie,
  createSeason,
  deleteEpisode,
  deleteMovie,
  deleteSeason,
  fetchMovies,
  fetchSeriesDetail,
  updateEpisode,
  updateMovie,
  updateSeason,
} from '../../api/admin'
import Modal from '../../components/Modal'
import Poster from '../../components/Poster'
import { Spinner } from '../../components/Skeletons'
import EpisodeForm from '../../components/admin/EpisodeForm'
import SeasonForm from '../../components/admin/SeasonForm'
import SeasonList from '../../components/admin/SeasonList'
import SeriesForm from '../../components/admin/SeriesForm'
import { useToast } from '../../context/ToastContext'

export default function AdminSeries() {
  const [series, setSeries] = useState(null)
  const [q, setQ] = useState('')
  const toast = useToast()

  // Modal série
  const [seriesModal, setSeriesModal] = useState(false)
  const [editingSeries, setEditingSeries] = useState(null)
  const [savingSeries, setSavingSeries] = useState(false)

  // Modal gestion (saisons & épisodes)
  const [managing, setManaging] = useState(null)

  // Modal saison
  const [seasonModal, setSeasonModal] = useState(false)
  const [editingSeason, setEditingSeason] = useState(null)
  const [seasonInitial, setSeasonInitial] = useState({ number: 1, title: '' })
  const [savingSeason, setSavingSeason] = useState(false)

  // Modal épisode
  const [episodeModal, setEpisodeModal] = useState(false)
  const [editingEpisode, setEditingEpisode] = useState(null)
  const [episodeSeasonId, setEpisodeSeasonId] = useState(null)
  const [episodeInitial, setEpisodeInitial] = useState(null)
  const [savingEpisode, setSavingEpisode] = useState(false)

  // Extension de saison : saisons chargées lors de l'édition d'une série existante
  const [editSeasons, setEditSeasons] = useState([])
  const [editSeasonId, setEditSeasonId] = useState(null)

  // Édition d'une série qui a déjà des épisodes → mode « ajouter des épisodes »
  const isEditingWithEpisodes = Boolean(editingSeries) && (editingSeries?.episodes_count ?? 0) > 0

  const load = async () => {
    try {
      const { data } = await fetchMovies({ per_page: 100, sort: 'latest', type: 'series' })
      setSeries(data.movies.data)
    } catch {
      setSeries([])
    }
  }

  const loadManaging = async (id) => {
    try {
      const { data } = await fetchSeriesDetail(id)
      setManaging(data.movie)
    } catch {
      toast.error('Impossible de charger la série')
    }
  }

  const loadEditSeasons = async (s) => {
    if ((s.episodes_count ?? 0) === 0) {
      setEditSeasons([])
      setEditSeasonId(null)
      return
    }
    try {
      const { data } = await fetchSeriesDetail(s.id)
      const seasons = data.movie?.seasons || []
      setEditSeasons(seasons)
      setEditSeasonId(seasons[seasons.length - 1]?.id ?? null)
    } catch {
      setEditSeasons([])
      setEditSeasonId(null)
    }
  }

  const nextSeasonNumber = () => {
    const nums = (managing?.seasons || []).map((s) => Number(s.number) || 0)
    return nums.length ? Math.max(...nums) + 1 : 1
  }

  const nextEpisodeNumber = (season) => {
    const nums = (season.episodes || []).map((e) => Number(e.number) || 0)
    return nums.length ? Math.max(...nums) + 1 : 1
  }

  const openCreate = () => {
    setEditingSeries(null)
    setEditSeasons([])
    setEditSeasonId(null)
    setSeriesModal(true)
  }

  const openEdit = (s) => {
    setEditingSeries(s)
    loadEditSeasons(s)
    setSeriesModal(true)
  }

  const openManage = async (s) => {
    await loadManaging(s.id)
  }

  const handleSeriesSubmit = async (fd, quickCount) => {
    setSavingSeries(true)
    try {
      const { data } = editingSeries
        ? await updateMovie(editingSeries.id, fd)
        : await createMovie(fd)
      toast.success(data.message)
      setSeriesModal(false)
      load()
      if (quickCount > 0 && data.movie?.id) {
        await loadManaging(data.movie.id)
      }
    } catch (err) {
      const errors = err.response?.data?.errors
      const msg = errors ? Object.values(errors)[0]?.[0] : "Erreur lors de l'enregistrement"
      toast.error(msg)
    } finally {
      setSavingSeries(false)
    }
  }

  const handleSeriesDelete = async (s) => {
    if (!window.confirm(`Supprimer définitivement la série « ${s.title} » et tous ses épisodes ?`)) return
    try {
      const { data } = await deleteMovie(s.id)
      toast.success(data.message)
      if (managing?.id === s.id) setManaging(null)
      load()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  // -------- Saisons --------
  const openSeasonCreate = () => {
    setEditingSeason(null)
    setSeasonInitial({ number: nextSeasonNumber(), title: '' })
    setSeasonModal(true)
  }

  const openSeasonEdit = (season) => {
    setEditingSeason(season)
    setSeasonInitial({ number: season.number, title: season.title || '' })
    setSeasonModal(true)
  }

  const handleSeasonSubmit = async (payload) => {
    setSavingSeason(true)
    try {
      const { data } = editingSeason
        ? await updateSeason(editingSeason.id, payload)
        : await createSeason(managing.id, payload)
      toast.success(data.message)
      setSeasonModal(false)
      loadManaging(managing.id)
      load()
    } catch (err) {
      const errors = err.response?.data?.errors
      const msg = errors ? Object.values(errors)[0]?.[0] : "Erreur lors de l'enregistrement"
      toast.error(msg)
    } finally {
      setSavingSeason(false)
    }
  }

  const handleSeasonDelete = async (season) => {
    if (!window.confirm(`Supprimer la saison ${season.number} et ses épisodes ?`)) return
    try {
      const { data } = await deleteSeason(season.id)
      toast.success(data.message)
      loadManaging(managing.id)
      load()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  // -------- Épisodes --------
  const openEpisodeCreate = (season) => {
    setEditingEpisode(null)
    setEpisodeSeasonId(season.id)
    setEpisodeInitial({ number: nextEpisodeNumber(season), title: '', description: '', duration: '', link: '', thumbnail_url: '' })
    setEpisodeModal(true)
  }

  const openEpisodeEdit = (episode) => {
    setEditingEpisode(episode)
    setEpisodeSeasonId(episode.season_id)
    setEpisodeInitial({
      number: episode.number,
      title: episode.title,
      description: episode.description || '',
      duration: episode.duration || '',
      link: episode.link || '',
      thumbnail_url: '',
    })
    setEpisodeModal(true)
  }

  const handleEpisodeSubmit = async (payload) => {
    setSavingEpisode(true)
    try {
      const { data } = editingEpisode
        ? await updateEpisode(editingEpisode.id, payload)
        : await createEpisode(episodeSeasonId, payload)
      toast.success(data.message)
      setEpisodeModal(false)
      loadManaging(managing.id)
      load()
    } catch (err) {
      const errors = err.response?.data?.errors
      const msg = errors ? Object.values(errors)[0]?.[0] : "Erreur lors de l'enregistrement"
      toast.error(msg)
    } finally {
      setSavingEpisode(false)
    }
  }

  const handleEpisodeDelete = async (episode) => {
    if (!window.confirm(`Supprimer l'épisode ${episode.number} « ${episode.title} » ?`)) return
    try {
      const { data } = await deleteEpisode(episode.id)
      toast.success(data.message)
      loadManaging(managing.id)
      load()
    } catch {
      toast.error('Erreur lors de la suppression')
    }
  }

  const filtered = (series || []).filter((s) => s.title.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="page-enter">
      <div className="admin-topbar">
        <div>
          <div className="crumb">Gestion</div>
          <h1>Séries</h1>
          <p className="sub">Catalogue : {series?.length ?? 0} série(s)</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={15} /> Ajouter une série
        </button>
      </div>

      <div className="filter-bar" style={{ marginBottom: '1.4rem' }}>
        <div className="select-wrap" style={{ flex: 1, maxWidth: 360 }}>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Rechercher une série par titre…"
            style={{ width: '100%', paddingRight: '2.4rem' }}
          />
          <Search size={15} style={{ position: 'absolute', right: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
        </div>
        <span className="count-cell">
          <Tv size={13} /> {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
        </span>
      </div>

      {series === null ? (
        <Spinner />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Affiche</th>
                <th>Titre</th>
                <th>Année</th>
                <th>Saisons</th>
                <th>Épisodes</th>
                <th>Note</th>
                <th>À la une</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td><Poster src={s.poster_url} title={s.title} className="table-poster" /></td>
                  <td>
                    <div className="cell-main">
                      <div>
                        <strong>{s.title}</strong>
                        <small>{s.director || '—'}</small>
                      </div>
                    </div>
                  </td>
                  <td>{s.year}</td>
                  <td>
                    <span className="count-cell">
                      <Layers size={13} /> {s.seasons_count ?? 0}
                    </span>
                  </td>
                  <td>
                    <span className="count-cell">
                      <ListVideo size={13} /> {s.episodes_count ?? 0}
                    </span>
                  </td>
                  <td>
                    <span className="flex items-center gap-1" style={{ color: 'var(--warning)', fontWeight: 700 }}>
                      <Star size={13} fill="currentColor" />
                      {Number(s.rating).toFixed(1)}
                    </span>
                  </td>
                  <td>
                    {s.featured ? (
                      <span className="badge badge-ok"><Star size={11} /> À la une</span>
                    ) : (
                      <span className="badge badge-off">Standard</span>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button className="icon-btn edit" onClick={() => openManage(s)} title="Gérer saisons & épisodes">
                        <ListVideo size={14} />
                      </button>
                      <button className="icon-btn edit" onClick={() => openEdit(s)} title="Modifier">
                        <Pencil size={14} />
                      </button>
                      <button className="icon-btn del" onClick={() => handleSeriesDelete(s)} title="Supprimer">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center muted" style={{ padding: '2.5rem' }}>
                    <Tv size={28} style={{ margin: '0 auto 0.6rem' }} />
                    Aucune série trouvée. Cliquez sur « Ajouter une série » pour commencer.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ---------- Modal série (ajout / édition) ---------- */}
      <Modal
        open={seriesModal}
        onClose={() => setSeriesModal(false)}
        title={editingSeries ? `Modifier : ${editingSeries.title}` : 'Ajouter une série'}
        className="modal-admin"
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setSeriesModal(false)}>Annuler</button>
            <button className="btn btn-primary" form="series-form" type="submit" disabled={savingSeries}>
              {savingSeries ? 'Enregistrement…' : editingSeries ? 'Enregistrer' : 'Ajouter la série'}
            </button>
          </>
        }
      >
        <SeriesForm
          key={editingSeries?.id ?? 'new'}
          editingSeries={editingSeries}
          editSeasons={editSeasons}
          editSeasonId={editSeasonId}
          isEditingWithEpisodes={isEditingWithEpisodes}
          onEditSeasonChange={setEditSeasonId}
          saving={savingSeries}
          onSubmit={handleSeriesSubmit}
        />
      </Modal>

      {/* ---------- Modal gestion saisons & épisodes ---------- */}
      <Modal
        open={Boolean(managing)}
        onClose={() => setManaging(null)}
        title={managing ? `Saisons & épisodes — ${managing.title}` : ''}
        wide
        className="modal-manage"
        footer={
          <button className="btn btn-outline" onClick={() => setManaging(null)}>Fermer</button>
        }
      >
        {managing && (
          <SeasonList
            managing={managing}
            onAddSeason={openSeasonCreate}
            onEditSeason={openSeasonEdit}
            onDeleteSeason={handleSeasonDelete}
            onAddEpisode={openEpisodeCreate}
            onEditEpisode={openEpisodeEdit}
            onDeleteEpisode={handleEpisodeDelete}
          />
        )}
      </Modal>

      {/* ---------- Modal saison ---------- */}
      <Modal
        open={seasonModal}
        onClose={() => setSeasonModal(false)}
        title={editingSeason ? 'Modifier la saison' : 'Ajouter une saison'}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setSeasonModal(false)}>Annuler</button>
            <button className="btn btn-primary" form="season-form" type="submit" disabled={savingSeason}>
              {savingSeason ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </>
        }
      >
        <SeasonForm
          key={editingSeason?.id ?? `new-${seasonInitial.number}`}
          initial={seasonInitial}
          saving={savingSeason}
          onSubmit={handleSeasonSubmit}
        />
      </Modal>

      {/* ---------- Modal épisode ---------- */}
      <Modal
        open={episodeModal}
        onClose={() => setEpisodeModal(false)}
        title={editingEpisode ? `Modifier l'épisode ${editingEpisode.number}` : 'Ajouter un épisode'}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setEpisodeModal(false)}>Annuler</button>
            <button className="btn btn-primary" form="episode-form" type="submit" disabled={savingEpisode}>
              {savingEpisode ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </>
        }
      >
        <EpisodeForm
          key={editingEpisode?.id ?? `new-${episodeInitial?.number}`}
          initial={episodeInitial}
          saving={savingEpisode}
          onSubmit={handleEpisodeSubmit}
        />
      </Modal>
    </div>
  )
}
