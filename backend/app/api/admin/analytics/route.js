import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'

export async function GET(request) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err

  const { data: reviews } = await supabase.from('reviews').select('rating').eq('is_approved', true)
  const rd = {}
  for (const r of reviews || []) rd[r.rating] = (rd[r.rating] || 0) + 1
  const ratingsDistribution = Object.keys(rd).sort().map((k) => ({ rating: Number(k), count: rd[k] }))

  const { data: movies } = await supabase.from('movies').select('genre,type,year').eq('type', 'movie')
  const mg = {}
  for (const m of movies || []) {
    const g = m.genre || 'Autre'
    mg[g] = (mg[g] || 0) + 1
  }
  const moviesByGenre = Object.entries(mg).map(([genre, count]) => ({ genre, count })).sort((a, b) => b.count - a.count)

  const { data: users } = await supabase.from('users').select('created_at').gte('created_at', new Date(Date.now() - 365 * 86400000).toISOString())
  const um = {}
  for (const u of users || []) {
    const key = u.created_at.slice(0, 7)
    um[key] = (um[key] || 0) + 1
  }
  const usersByMonth = Object.keys(um).sort().map((month) => ({ month, count: um[month] }))

  const my = {}
  for (const m of movies || []) {
    my[m.year] = (my[m.year] || 0) + 1
  }
  const moviesByYear = Object.entries(my).map(([year, count]) => ({ year: Number(year), count })).sort((a, b) => b.year - a.year)

  return NextResponse.json({
    success: true,
    analytics: {
      ratings_distribution: ratingsDistribution,
      movies_by_genre: moviesByGenre,
      users_by_month: usersByMonth,
      movies_by_year: moviesByYear,
    },
  })
}
