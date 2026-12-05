import { supabase } from './supabase.js'

export async function genresForMovie(movieId) {
  const { data } = await supabase
    .from('movie_genres')
    .select('genre_id, genres(name)')
    .eq('movie_id', movieId)
  return (data || []).map((r) => r.genres?.name).filter(Boolean)
}

export function movieToApi(m, opts = {}) {
  const genresList = opts.genresList || (Array.isArray(m.genres_list) ? m.genres_list : [])
  return {
    id: m.id,
    type: m.type,
    title: m.title,
    description: m.description,
    year: m.year,
    genre: m.genre,
    genres_list: genresList,
    duration: m.duration,
    director: m.director,
    cast: m.cast,
    poster_url: m.poster_path,
    trailer_url: m.trailer_url,
    link: m.link,
    rating: Number(m.rating || 0),
    views_count: m.views_count || 0,
    featured: !!m.featured,
    seasons_count: m.seasons_count || 0,
    episodes_count: m.episodes_count || 0,
    seasons: opts.seasons,
    created_at: m.created_at,
  }
}

export function userToApi(u) {
  const { password, ...rest } = u
  return {
    ...rest,
    avatar_url: u.avatar,
  }
}
