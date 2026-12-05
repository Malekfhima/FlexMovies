import axios from 'axios'

export const TOKEN_KEY = 'movieflex_token'
export const USER_KEY = 'movieflex_user'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    const isAuthRoute = url.includes('/login') || url.includes('/register')

    if (status === 401 && !isAuthRoute) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      window.dispatchEvent(new Event('movieflex:logout'))
    }
    return Promise.reject(error)
  },
)

export default api
