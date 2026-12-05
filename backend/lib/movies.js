import { supabase } from './supabase.js'
import { genresForMovie } from './serialize.js'

export async function enrichMovie(m) {
  if (!m) return m
  const { data: seasons } = await supabase.from('seasons').select('id').eq('movie_id', m.id)
  const seasonIds = (seasons || []).map((s) => s.id)
  m.seasons_count = seasonIds.length
  if (seasonIds.length) {
    const { count: ec } = await supabase.from('episodes').select('*', { count: 'exact', head: true }).in('season_id', seasonIds)
    m.episodes_count = ec || 0
  } else {
    m.episodes_count = 0
  }
  m.genres_list = await genresForMovie(m.id)
  return m
}

export async function enrichMovies(list) {
  return Promise.all(list.map(enrichMovie))
}

export async function getMovieById(id) {
  const { data, error } = await supabase.from('movies').select('*').eq('id', id).single()
  if (error) return null
  return enrichMovie(data)
}
