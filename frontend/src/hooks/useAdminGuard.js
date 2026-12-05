import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export const ADMIN_ROLES = ['admin', 'moderateur']

/**
 * Garde d'accès admin côté frontend (en complément du middleware backend).
 * - requireAdmin=false → admin OU modérateur (contenu)
 * - requireAdmin=true  → admin uniquement (utilisateurs & rôles)
 */
export default function useAdminGuard({ requireAdmin = false } = {}) {
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) {
      navigate('/connexion', { replace: true })
      return
    }
    const allowed = requireAdmin ? user.role === 'admin' : ADMIN_ROLES.includes(user.role)
    if (!allowed) navigate('/', { replace: true })
  }, [user, navigate, requireAdmin])

  return user
}
