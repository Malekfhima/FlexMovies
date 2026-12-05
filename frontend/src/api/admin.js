import api from './client'

// ---------------------------------------------------------------
// Films & séries
// ---------------------------------------------------------------
export const fetchMovies = (params) => api.get('/movies', { params })
export const createMovie = (formData) =>
  api.post('/admin/movies', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
export const updateMovie = (id, formData) =>
  api.put(`/admin/movies/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
export const deleteMovie = (id) => api.delete(`/admin/movies/${id}`)
export const fetchSeriesDetail = (id) => api.get(`/admin/series/${id}`)

// ---------------------------------------------------------------
// Saisons & épisodes
// ---------------------------------------------------------------
export const createSeason = (movieId, payload) => api.post(`/admin/series/${movieId}/seasons`, payload)
export const updateSeason = (id, payload) => api.put(`/admin/seasons/${id}`, payload)
export const deleteSeason = (id) => api.delete(`/admin/seasons/${id}`)
export const createEpisode = (seasonId, payload) => api.post(`/admin/seasons/${seasonId}/episodes`, payload)
export const updateEpisode = (id, payload) => api.put(`/admin/episodes/${id}`, payload)
export const deleteEpisode = (id) => api.delete(`/admin/episodes/${id}`)

// ---------------------------------------------------------------
// Utilisateurs
// ---------------------------------------------------------------
export const fetchUsers = (params) => api.get('/admin/users', { params })
export const fetchUserActivity = (id) => api.get(`/admin/users/${id}/activity`)
export const updateUser = (id, payload) => api.put(`/admin/users/${id}`, payload)
export const deleteUser = (id) => api.delete(`/admin/users/${id}`)
export const bulkUpdateUsers = (payload) => api.post('/admin/users/bulk', payload)

// ---------------------------------------------------------------
// Statistiques & analytics
// ---------------------------------------------------------------
export const fetchStats = () => api.get('/admin/stats')
export const fetchAnalytics = (params) => api.get('/admin/analytics', { params })
