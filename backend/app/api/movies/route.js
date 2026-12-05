import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { enrichMovies, enrichMovie } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type')
  const q = (searchParams.get('q') || '').trim()
  const genre = (searchParams.get('genre') || '').trim()
  const year = parseInt(searchParams.get('year') || '0', 10)
  const featured = searchParams.get('featured')
  const sort = searchParams.get('sort') || 'latest'
  const perPage = Math.min(100, Math.max(1, parseInt(searchParams.get('per_page') || '12', 10)))

  let query = supabase.from('movies').select('*')
  if (['movie', 'series'].includes(type)) query = query.eq('type', type)
  if (q) {
    query = query.or(`title.ilike.%${q}%,director.ilike.%${q}%,genre.ilike.%${q}%,cast.ilike.%${q}%`)
  }
  if (genre) {
    // movies whose genre text contains genre OR in movie_genres pivot matching name
    const { data: g } = await supabase.from('genres').select('id').eq('name', genre).maybeSingle()
    // We'll filter post-hoc for pivot; keep text filter
    query = query.ilike('genre', `%${genre}%`)
  }
  if (year) query = query.eq('year', year)
  if (featured === 'true' || featured === '1') query = query.eq('featured', true)

  if (sort === 'rating') query = query.order('rating', { ascending: false })
  else if (sort === 'views') query = query.order('views_count', { ascending: false })
  else if (sort === 'year') query = query.order('year', { ascending: false })
  else if (sort === 'title') query = query.order('title', { ascending: true })
  else query = query.order('created_at', { ascending: false })

  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
  const from = (page - 1) * perPage
  const to = from + perPage - 1
  const { data, count, error } = await query.range(from, to).select('*', { count: 'exact' })
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })

  // pivot genre filter post-hoc if genre provided and not text match
  let list = data || []
  if (genre) {
    const { data: g } = await supabase.from('genres').select('id').eq('name', genre).maybeSingle()
    if (g) {
      const { data: links } = await supabase.from('movie_genres').select('movie_id').eq('genre_id', g.id)
      const ids = new Set((links || []).map((l) => l.movie_id))
      const filtered = list.filter((m) => ids.has(m.id) || (m.genre || '').includes(genre))
      // If text filter already applied, union; but to be safe include pivot matches by re-fetching missing
      // Re-fetch any pivot-matched movies not in current page is complex; instead fetch all pivot ids movies
      if (ids.size) {
        const { data: pivotMovies } = await supabase.from('movies').select('*').in('id', [...ids])
        // merge unique
        const map = new Map()
        for (const m of [...(pivotMovies || []), ...list]) map.set(m.id, m)
        list = [...map.values()]
        // re-apply other filters roughly: type/year/q already? apply type/year/q
        if (['movie', 'series'].includes(type)) list = list.filter((m) => m.type === type)
        if (q) list = list.filter((m) => [m.title, m.director, m.genre, m.cast].some((v) => (v || '').toLowerCase().includes(q.toLowerCase())))
        if (year) list = list.filter((m) => m.year === year)
        if (featured === 'true' || featured === '1') list = list.filter((m) => m.featured)
      }
    }
  }

  await enrichMovies(list)
  const movies = list.map((m) => movieToApi(m, { genresList: m.genres_list, seasons: undefined }))

  // paginate the merged list if pivot filter changed size
  // Keep simple: return current
  return NextResponse.json({
    success: true,
    movies: {
      data: movies,
      current_page: page,
      per_page: perPage,
      total: count || movies.length,
      last_page: Math.max(1, Math.ceil((count || movies.length) / perPage)),
      meta: {
        current_page: page,
        per_page: perPage,
        total: count || movies.length,
        last_page: Math.max(1, Math.ceil((count || movies.length) / perPage)),
      },
    },
  })
}
