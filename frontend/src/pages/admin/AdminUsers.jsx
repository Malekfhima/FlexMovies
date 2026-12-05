import { useEffect, useState } from 'react'
import {
  Activity,
  Bookmark,
  CheckSquare,
  Heart,
  MessageSquare,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { bulkUpdateUsers, deleteUser, fetchUserActivity, fetchUsers, updateUser } from '../../api/admin'
import Modal from '../../components/Modal'
import Pagination from '../../components/Pagination'
import { Spinner } from '../../components/Skeletons'
import useAdminGuard from '../../hooks/useAdminGuard'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { formatDateTime, initials } from '../../utils/format'

const TONES = ['red', 'violet', 'green', 'blue', 'amber', 'pink']

const EMPTY_FILTERS = { q: '', role: '', is_active: '', registered_from: '', registered_to: '' }
const EMPTY_FORM = { username: '', email: '', role: 'spectateur', is_active: true, password: '' }

const ROLE_META = {
  admin: { label: 'Admin', cls: 'badge-admin', icon: ShieldCheck },
  moderateur: { label: 'Modérateur', cls: 'badge-mod', icon: UserCog },
  spectateur: { label: 'Membre', cls: 'badge-user', icon: null },
}

export default function AdminUsers() {
  useAdminGuard({ requireAdmin: true })
  const { user: me } = useAuth()
  const toast = useToast()

  const [users, setUsers] = useState(null)
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 })
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [page, setPage] = useState(1)
  const [perPage] = useState(15)

  // Sélection & actions groupées
  const [selected, setSelected] = useState(new Set())
  const [bulkRole, setBulkRole] = useState('spectateur')

  // Modals
  const [editTarget, setEditTarget] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [activityUser, setActivityUser] = useState(null)
  const [activityData, setActivityData] = useState(null)
  const [confirm, setConfirm] = useState(null) // { title, message, danger, confirmLabel, action }

  const load = async (nextPage = page, nextFilters = filters) => {
    setUsers(null)
    try {
      const params = { per_page: perPage, page: nextPage }
      Object.entries(nextFilters).forEach(([k, v]) => {
        if (v) params[k] = v
      })
      const { data } = await fetchUsers(params)
      setUsers(data.users.data)
      setPagination({
        current_page: data.users.current_page,
        last_page: data.users.last_page,
        total: data.users.total,
      })
    } catch {
      setUsers([])
    }
  }

  useEffect(() => {
    load(1, EMPTY_FILTERS)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const resetFilters = (next) => {
    setFilters(next)
    setSelected(new Set())
    setPage(1)
    load(1, next)
  }

  const setFilter = (key) => (e) => {
    resetFilters({ ...filters, [key]: e.target.value })
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setSelected(new Set())
    setPage(1)
    load(1, filters)
  }

  const changePage = (p) => {
    setPage(p)
    setSelected(new Set())
    load(p, filters)
  }

  // -------- Sélection --------
  const toggleAll = () => {
    if (!users) return
    const ids = users.map((u) => u.id)
    setSelected((prev) => (ids.every((id) => prev.has(id)) ? new Set() : new Set(ids)))
  }

  const toggleOne = (id) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // -------- CRUD --------
  const openEdit = (u) => {
    setEditTarget(u)
    setForm({
      username: u.username,
      email: u.email,
      role: u.role,
      is_active: Boolean(u.is_active),
      password: '',
    })
  }

  const doUpdate = async () => {
    setSaving(true)
    try {
      const { data } = await updateUser(editTarget.id, form)
      toast.success(data.message)
      setEditTarget(null)
      load()
    } catch (err) {
      const errors = err.response?.data?.errors
      toast.error(errors ? Object.values(errors)[0]?.[0] : 'Erreur lors de la mise à jour')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    // Passage au rôle admin → confirmation obligatoire
    if (form.role === 'admin' && editTarget.role !== 'admin') {
      setConfirm({
        title: 'Promouvoir administrateur',
        message: `Promouvoir « ${editTarget.username} » au rôle Administrateur ? Il obtiendra l'accès complet à la gestion des utilisateurs et des rôles.`,
        confirmLabel: 'Confirmer',
        action: doUpdate,
      })
      return
    }
    await doUpdate()
  }

  const requestDelete = (u) => {
    setConfirm({
      title: 'Supprimer l\'utilisateur',
      message: `Supprimer définitivement « ${u.username} » (${u.email}) ? Cette action est irréversible.`,
      danger: true,
      confirmLabel: 'Supprimer',
      action: async () => {
        try {
          const { data } = await deleteUser(u.id)
          toast.success(data.message)
          load()
        } catch (err) {
          toast.error(err.response?.data?.message || 'Erreur lors de la suppression')
        }
      },
    })
  }

  const handleBulk = async (action) => {
    if (selected.size === 0) return
    try {
      const { data } = await bulkUpdateUsers({ ids: [...selected], action })
      toast.success(data.message)
      setSelected(new Set())
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'action groupée')
    }
  }

  const handleBulkRole = () => {
    if (selected.size === 0) return
    const apply = async () => {
      try {
        const { data } = await bulkUpdateUsers({ ids: [...selected], action: 'role', role: bulkRole })
        toast.success(data.message)
        setSelected(new Set())
        load()
      } catch (err) {
        toast.error(err.response?.data?.message || 'Erreur lors de l\'action groupée')
      }
    }
    if (bulkRole === 'admin') {
      setConfirm({
        title: 'Changer le rôle en masse',
        message: `Promouvoir ${selected.size} utilisateur(s) au rôle Administrateur ?`,
        confirmLabel: 'Confirmer',
        action: apply,
      })
    } else {
      apply()
    }
  }

  const confirmRun = async () => {
    const c = confirm
    setConfirm(null)
    if (c?.action) await c.action()
  }

  // -------- Historique d'activité --------
  const openActivity = async (u) => {
    setActivityUser(u)
    setActivityData(null)
    try {
      const { data } = await fetchUserActivity(u.id)
      setActivityData(data)
    } catch {
      setActivityData(null)
      toast.error('Impossible de charger l\'activité')
    }
  }

  const hasFilters = Object.values(filters).some((v) => v !== '')
  const allSelected = users?.length > 0 && users.every((u) => selected.has(u.id))

  return (
    <div className="page-enter">
      <div className="admin-topbar">
        <div>
          <div className="crumb">Gestion</div>
          <h1>Utilisateurs</h1>
          <p className="sub">{pagination.total} compte(s) enregistré(s)</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="filter-bar" style={{ marginBottom: '1.4rem' }}>
        <form onSubmit={handleSearch} className="flex gap-1" style={{ flex: 1, minWidth: 260 }}>
          <div className="select-wrap" style={{ flex: 1 }}>
            <input
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="Rechercher par nom ou email…"
              style={{ width: '100%', paddingRight: '2.4rem' }}
            />
            <Search size={15} style={{ position: 'absolute', right: '0.9rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
          </div>
          <button className="btn btn-outline btn-sm" type="submit">Rechercher</button>
        </form>
        <select className="select" style={{ width: 'auto' }} value={filters.role} onChange={setFilter('role')}>
          <option value="">Tous les rôles</option>
          <option value="admin">Admin</option>
          <option value="moderateur">Modérateur</option>
          <option value="spectateur">Membre</option>
        </select>
        <select className="select" style={{ width: 'auto' }} value={filters.is_active} onChange={setFilter('is_active')}>
          <option value="">Tous les statuts</option>
          <option value="1">Actifs</option>
          <option value="0">Inactifs</option>
        </select>
        <input type="date" className="input" style={{ width: 'auto' }} value={filters.registered_from} onChange={setFilter('registered_from')} title="Inscrit depuis" />
        <input type="date" className="input" style={{ width: 'auto' }} value={filters.registered_to} onChange={setFilter('registered_to')} title="Inscrit jusqu'au" />
        {hasFilters && (
          <button className="btn btn-ghost btn-sm" onClick={() => resetFilters(EMPTY_FILTERS)}>
            <X size={13} /> Réinitialiser
          </button>
        )}
      </div>

      {/* Barre d'actions groupées */}
      {selected.size > 0 && (
        <div className="bulk-bar">
          <strong style={{ whiteSpace: 'nowrap' }}>
            <CheckSquare size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
            {selected.size} sélectionné(s)
          </strong>
          <button className="btn btn-outline btn-sm" onClick={() => handleBulk('activate')}>
            <Activity size={13} /> Activer
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => handleBulk('deactivate')}>
            <Activity size={13} /> Désactiver
          </button>
          <select className="select" style={{ width: 'auto', padding: '0.4rem 2rem 0.4rem 0.9rem' }} value={bulkRole} onChange={(e) => setBulkRole(e.target.value)}>
            <option value="spectateur">Membre</option>
            <option value="moderateur">Modérateur</option>
            <option value="admin">Admin</option>
          </select>
          <button className="btn btn-primary btn-sm" onClick={handleBulkRole}>
            <ShieldCheck size={13} /> Appliquer le rôle
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setSelected(new Set())}>
            <X size={13} /> Annuler la sélection
          </button>
        </div>
      )}

      {users === null ? (
        <Spinner />
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Tout sélectionner" />
                  </th>
                  <th>Utilisateur</th>
                  <th>Email</th>
                  <th>Rôle</th>
                  <th>Statut</th>
                  <th>Inscription</th>
                  <th>Activité</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => {
                  const roleMeta = ROLE_META[u.role] ?? ROLE_META.spectateur
                  const RoleIcon = roleMeta.icon
                  return (
                    <tr key={u.id} className={selected.has(u.id) ? 'row-selected' : ''}>
                      <td>
                        <input type="checkbox" checked={selected.has(u.id)} onChange={() => toggleOne(u.id)} aria-label={`Sélectionner ${u.username}`} />
                      </td>
                      <td>
                        <div className="cell-main">
                          <span className={`avatar-tile ${TONES[idx % TONES.length]}`}>
                            {initials(u.username)}
                          </span>
                          <div>
                            <strong>
                              {u.username}
                              {u.id === me?.id && (
                                <span className="muted" style={{ fontWeight: 400, fontSize: '0.75rem' }}> (vous)</span>
                              )}
                            </strong>
                            <small>#{u.id}</small>
                          </div>
                        </div>
                      </td>
                      <td className="muted">{u.email}</td>
                      <td>
                        <span className={`badge ${roleMeta.cls}`}>
                          {RoleIcon && <RoleIcon size={11} />}
                          {roleMeta.label}
                        </span>
                      </td>
                      <td>
                        {u.is_active ? (
                          <span className="badge badge-ok">Actif</span>
                        ) : (
                          <span className="badge badge-off">Inactif</span>
                        )}
                      </td>
                      <td className="muted">{formatDateTime(u.created_at)}</td>
                      <td>
                        <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                          <span className="count-cell" title="Avis"><MessageSquare size={12} /> {u.reviews_count}</span>
                          <span className="count-cell" title="Watchlist"><Bookmark size={12} /> {u.watchlist_count}</span>
                          <span className="count-cell" title="Favoris"><Heart size={12} /> {u.favorites_count}</span>
                        </div>
                      </td>
                      <td>
                        <div className="flex gap-1">
                          <button className="icon-btn edit" onClick={() => openActivity(u)} title="Historique d'activité">
                            <Activity size={14} />
                          </button>
                          <button className="icon-btn edit" onClick={() => openEdit(u)} title="Modifier">
                            <Pencil size={14} />
                          </button>
                          {u.id !== me?.id && (
                            <button className="icon-btn del" onClick={() => requestDelete(u)} title="Supprimer">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center muted" style={{ padding: '2.5rem' }}>
                      <Users size={28} style={{ margin: '0 auto 0.6rem' }} />
                      Aucun utilisateur trouvé.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <Pagination page={pagination.current_page} totalPages={pagination.last_page} onChange={changePage} />
        </>
      )}

      {/* Modal édition */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Modifier : ${editTarget?.username ?? ''}`}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setEditTarget(null)}>Annuler</button>
            <button className="btn btn-primary" form="user-form" type="submit" disabled={saving}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </>
        }
      >
        <form id="user-form" onSubmit={handleSubmit}>
          <div className="field">
            <label>Nom d'utilisateur</label>
            <input className="input" value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} required />
          </div>
          <div className="field">
            <label>Email</label>
            <input type="email" className="input" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
          </div>
          <div className="form-grid form-grid-2">
            <div className="field">
              <label>Rôle</label>
              <select className="select" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                <option value="spectateur">Spectateur</option>
                <option value="moderateur">Modérateur</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
            <div className="field">
              <label>Statut</label>
              <select className="select" value={form.is_active ? '1' : '0'} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.value === '1' }))}>
                <option value="1">Actif</option>
                <option value="0">Inactif</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>Nouveau mot de passe <span className="muted">(laisser vide pour ne pas changer)</span></label>
            <input type="password" className="input" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} minLength={6} autoComplete="new-password" />
          </div>
        </form>
      </Modal>

      {/* Modal historique d'activité */}
      <Modal
        open={Boolean(activityUser)}
        onClose={() => { setActivityUser(null); setActivityData(null) }}
        title={`Activité : ${activityUser?.username ?? ''}`}
        wide
        footer={<button className="btn btn-outline" onClick={() => { setActivityUser(null); setActivityData(null) }}>Fermer</button>}
      >
        {activityUser && !activityData && <Spinner />}
        {activityData && (
          <div className="activity-view">
            <div className="activity-stats">
              <div className="fact">
                <div className="k">Rôle</div>
                <div className="v">{(ROLE_META[activityData.user.role] ?? ROLE_META.spectateur).label}</div>
              </div>
              <div className="fact">
                <div className="k">Statut</div>
                <div className="v">{activityData.user.is_active ? 'Actif' : 'Inactif'}</div>
              </div>
              <div className="fact">
                <div className="k">Inscription</div>
                <div className="v">{formatDateTime(activityData.user.created_at)}</div>
              </div>
              <div className="fact">
                <div className="k">Dernière connexion</div>
                <div className="v">{activityData.user.last_login ? formatDateTime(activityData.user.last_login) : '—'}</div>
              </div>
              <div className="fact">
                <div className="k">Avis postés</div>
                <div className="v">{activityData.user.reviews_count}</div>
              </div>
              <div className="fact">
                <div className="k">Watchlist</div>
                <div className="v">{activityData.user.watchlist_count}</div>
              </div>
              <div className="fact">
                <div className="k">Favoris</div>
                <div className="v">{activityData.user.favorites_count}</div>
              </div>
            </div>

            <h4 className="form-section-title" style={{ marginTop: '1.2rem' }}>Dernières actions d'administration</h4>
            {activityData.logs?.length > 0 ? (
              <div className="activity-logs">
                {activityData.logs.map((log) => (
                  <div key={log.id} className="activity-log">
                    <span className="count-cell">{formatDateTime(log.created_at)}</span>
                    <span className="muted" style={{ fontSize: '0.85rem' }}>{log.description || log.action}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted" style={{ fontSize: '0.9rem' }}>Aucune action d'administration enregistrée.</p>
            )}
          </div>
        )}
      </Modal>

      {/* Modal de confirmation obligatoire */}
      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title ?? 'Confirmation'}
        footer={
          <>
            <button className="btn btn-outline" onClick={() => setConfirm(null)}>Annuler</button>
            <button className={`btn ${confirm?.danger ? 'btn-danger' : 'btn-primary'}`} onClick={confirmRun}>
              {confirm?.confirmLabel ?? 'Confirmer'}
            </button>
          </>
        }
      >
        <p>{confirm?.message}</p>
      </Modal>
    </div>
  )
}
