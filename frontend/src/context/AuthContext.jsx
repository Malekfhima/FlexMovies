import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api, { TOKEN_KEY, USER_KEY } from '../api/client'

const AuthContext = createContext(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const handleLogout = () => setUser(null)
    window.addEventListener('movieflex:logout', handleLogout)
    return () => window.removeEventListener('movieflex:logout', handleLogout)
  }, [])

  const applySession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setUser(data.user)
  }, [])

  const login = useCallback(
    async (username, password) => {
      setLoading(true)
      try {
        const { data } = await api.post('/login', { username, password })
        applySession(data)
        return { ok: true, data }
      } catch (err) {
        return {
          ok: false,
          message: err.response?.data?.message || 'Erreur de connexion. Réessayez.',
        }
      } finally {
        setLoading(false)
      }
    },
    [applySession],
  )

  const register = useCallback(
    async (username, email, password) => {
      setLoading(true)
      try {
        const { data } = await api.post('/register', { username, email, password })
        applySession(data)
        return { ok: true, data }
      } catch (err) {
        const errors = err.response?.data?.errors
        const firstError = errors ? Object.values(errors)[0]?.[0] : null
        return {
          ok: false,
          message: firstError || err.response?.data?.message || "Erreur d'inscription. Réessayez.",
        }
      } finally {
        setLoading(false)
      }
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    try {
      await api.post('/logout')
    } catch {
      // ignore network errors on logout
    }
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/me')
      setUser(data.user)
      localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    } catch {
      // token expired — handled by interceptor
    }
  }, [])

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}
