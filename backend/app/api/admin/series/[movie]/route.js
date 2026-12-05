import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'
import { enrichMovie } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

export async function GET(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const id = params.movie
  const { data: movie } = await supabase.from('movies').select('*').eq('id', id).single()
  if (!movie || movie.type !== 'series') return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  await enrichMovie(movie)
  // load seasons+episodes
  const { data: seasons } = await supabase.from('seasons').select('*').eq('movie_id', id).order('number')
  const seasonIds = (seasons || []).map((s) => s.id)
  let epsBySeason = {}
  if (seasonIds.length) {
    const { data: eps } = await supabase.from('episodes').select('*').in('season_id', seasonIds).order('number')
    for (const e of eps || []) {
      if (!epsBySeason[e.season_id]) epsBySeason[e.season_id] = []
      epsBySeason[e.season_id].push({ ...e, thumbnail_url: e.thumbnail_path })
    }
  }
  movie.seasons = (seasons || []).map((s) => ({ ...s, episodes: epsBySeason[s.id] || [] }))
  return NextResponse.json({ success: true, movie: movieToApi(movie, { genresList: movie.genres_list, seasons: movie.seasons }) })
}
