import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute'
import Home from './pages/Home'
import Browse from './pages/Browse'
import MovieDetails from './pages/MovieDetails'
import Watchlist from './pages/Watchlist'
import Favorites from './pages/Favorites'
import Profile from './pages/Profile'
import Login from './pages/Login'
import Register from './pages/Register'
import NotFound from './pages/NotFound'
import { Spinner } from './components/Skeletons'

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const AdminMovies = lazy(() => import('./pages/admin/AdminMovies'))
const AdminSeries = lazy(() => import('./pages/admin/AdminSeries'))
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'))
const Analytics = lazy(() => import('./pages/admin/Analytics'))

function AdminSuspense({ children }) {
  return (
    <Suspense
      fallback={
        <div className="center-wrap">
          <Spinner />
        </div>
      }
    >
      {children}
    </Suspense>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/films" element={<Browse />} />
        <Route path="/series" element={<Browse type="series" />} />
        <Route path="/explorer" element={<Browse type="all" />} />
        <Route path="/film/:id" element={<MovieDetails />} />
        <Route path="/connexion" element={<Login />} />
        <Route path="/inscription" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/watchlist" element={<Watchlist />} />
          <Route path="/favoris" element={<Favorites />} />
          <Route path="/profil" element={<Profile />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Shell admin dédié : pas de navbar ni footer du site.
          AdminRoute = garde d'accès (rend Outlet), AdminLayout = layout avec sidebar */}
      <Route element={<AdminRoute />}>
        <Route
          element={
            <AdminSuspense>
              <AdminLayout />
            </AdminSuspense>
          }
        >
          <Route
            path="/admin"
            element={
              <AdminSuspense>
                <Dashboard />
              </AdminSuspense>
            }
          />
          <Route
            path="/admin/films"
            element={
              <AdminSuspense>
                <AdminMovies />
              </AdminSuspense>
            }
          />
          <Route
            path="/admin/series"
            element={
              <AdminSuspense>
                <AdminSeries />
              </AdminSuspense>
            }
          />
          <Route
            path="/admin/utilisateurs"
            element={
              <AdminSuspense>
                <AdminUsers />
              </AdminSuspense>
            }
          />
          <Route
            path="/admin/statistiques"
            element={
              <AdminSuspense>
                <Analytics />
              </AdminSuspense>
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}
