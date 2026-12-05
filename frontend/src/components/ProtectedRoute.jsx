import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute() {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/connexion" state={{ from: location.pathname }} replace />
  }
  return <Outlet />
}

export function AdminRoute() {
  const { user } = useAuth()

  if (!user) {
    return <Navigate to="/connexion" replace />
  }
  // Admin OU modérateur accèdent au shell admin ;
  // les pages « utilisateurs & rôles » restent réservées à l'admin (useAdminGuard).
  if (!['admin', 'moderateur'].includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
