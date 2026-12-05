import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'
import { enrichMovies } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

export async function GET(request) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const [
    { count: totalUsers },
    { count: totalMovies },
    { count: totalSeries },
    { count: totalEpisodes },
    { count: totalReviews },
    { data: approvedReviews },
    { count: totalWatchlist },
    { count: totalFavorites },
  ] = await Promise.all([
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('movies').select('*', { count: 'exact', head: true }).eq('type', 'movie'),
    supabase.from('movies').select('*', { count: 'exact', head: true }).eq('type', 'series'),
    supabase.from('episodes').select('*', { count: 'exact', head: true }),
    supabase.from('reviews').select('*', { count: 'exact', head: true }),
    supabase.from('reviews').select('rating').eq('is_approved', true),
    supabase.from('watchlist').select('*', { count: 'exact', head: true }),
    supabase.from('favorites').select('*', { count: 'exact', head: true }),
  ])
  const avgRating = approvedReviews && approvedReviews.length
    ? approvedReviews.reduce((s, r) => s + r.rating, 0) / approvedReviews.length
    : 0
  const { data: viewsData } = await supabase.from('movies').select('views_count')
  const totalViews = (viewsData || []).reduce((s, m) => s + (m.views_count || 0), 0)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString()
  const { count: newUsers30 } = await supabase.from('users').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo)
  const { count: newMovies30 } = await supabase.from('movies').select('*', { count: 'exact', head: true }).eq('type', 'movie').gte('created_at', thirtyDaysAgo)

  const { data: top } = await supabase.from('movies').select('*').order('rating', { ascending: false }).limit(5)
  await enrichMovies(top || [])
  const topMovies = (top || []).map((m) => movieToApi(m, { genresList: m.genres_list }))

  const { data: recentUsers } = await supabase.from('users').select('id,username,email,role,created_at').order('created_at', { ascending: false }).limit(5)
  const { data: recentReviews } = await supabase
    .from('reviews')
    .select('*, users(id,username), movies(id,title)')
    .order('created_at', { ascending: false })
    .limit(6)

  return NextResponse.json({
    success: true,
    stats: {
      total_users: totalUsers || 0,
      total_movies: totalMovies || 0,
      total_series: totalSeries || 0,
      total_episodes: totalEpisodes || 0,
      total_reviews: totalReviews || 0,
      avg_rating: Math.round(avgRating * 10) / 10,
      total_watchlist: totalWatchlist || 0,
      total_favorites: totalFavorites || 0,
      total_views: totalViews,
      new_users_30d: newUsers30 || 0,
      new_movies_30d: newMovies30 || 0,
      top_movies: topMovies,
      recent_users: recentUsers || [],
      recent_reviews: (recentReviews || []).map((r) => ({ ...r, user: r.users, movie: r.movies })),
    },
  })
}
