import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'
import { enrichMovie } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

export async function GET(request, { params }) {
  const id = params.id
  const { data: movie } = await supabase.from('movies').select('*').eq('id', id).single()
  if (!movie) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })

  // increment views
  await supabase.from('movies').update({ views_count: (movie.views_count || 0) + 1 }).eq('id', id)
  movie.views_count = (movie.views_count || 0) + 1

  await enrichMovie(movie)

  const user = await getUserFromRequest(request)

  // reviews
  const { data: reviews } = await supabase
    .from('reviews')
    .select('*, users(id,username,avatar)')
    .eq('movie_id', id)
    .eq('is_approved', true)
    .order('created_at', { ascending: false })

  // similar
  const { data: similar } = await supabase
    .from('movies')
    .select('*')
    .neq('id', id)
    .or(`genre.ilike.%${movie.genre || ''}%`)
    .limit(6)

  // seasons + episodes for series
  if (movie.type === 'series') {
    const { data: seasons } = await supabase.from('seasons').select('*').eq('movie_id', id).order('number')
    const seasonIds = (seasons || []).map((s) => s.id)
    let episodesBySeason = {}
    if (seasonIds.length) {
      const { data: eps } = await supabase.from('episodes').select('*').in('season_id', seasonIds).order('number')
      for (const e of eps || []) {
        if (!episodesBySeason[e.season_id]) episodesBySeason[e.season_id] = []
        episodesBySeason[e.season_id].push(e)
      }
    }
    // progress for user
    let progressMap = {}
    if (user) {
      const allEpIds = Object.values(episodesBySeason).flat().map((e) => e.id)
      if (allEpIds.length) {
        const { data: prog } = await supabase.from('episode_progress').select('*').eq('user_id', user.id).in('episode_id', allEpIds)
        for (const p of prog || []) progressMap[p.episode_id] = p
      }
    }
    movie.seasons = (seasons || []).map((s) => ({
      ...s,
      episodes: (episodesBySeason[s.id] || []).map((e) => ({
        ...e,
        thumbnail_url: e.thumbnail_path,
        progress: progressMap[e.id]
          ? {
              position_seconds: progressMap[e.id].position_seconds,
              completed: progressMap[e.id].completed,
              updated_at: progressMap[e.id].updated_at,
            }
          : null,
      })),
    }))
  }

  const data = movieToApi(movie, { genresList: movie.genres_list, seasons: movie.seasons })
  data.reviews_count = (reviews || []).length
  data.reviews = reviews || []
  // similar enriched
  await Promise.all((similar || []).map((m) => enrichMovie(m)))
  data.similar_movies = (similar || []).map((m) => movieToApi(m, { genresList: m.genres_list }))

  // in_watchlist / in_favorites / my_review
  if (user) {
    const [{ data: w }, { data: f }, { data: mr }] = await Promise.all([
      supabase.from('watchlist').select('id').eq('user_id', user.id).eq('movie_id', id).maybeSingle(),
      supabase.from('favorites').select('id').eq('user_id', user.id).eq('movie_id', id).maybeSingle(),
      supabase.from('reviews').select('*').eq('user_id', user.id).eq('movie_id', id).maybeSingle(),
    ])
    data.in_watchlist = !!w
    data.in_favorites = !!f
    data.my_review = mr || null
  } else {
    data.in_watchlist = false
    data.in_favorites = false
    data.my_review = null
  }

  return NextResponse.json({ success: true, movie: data })
}
