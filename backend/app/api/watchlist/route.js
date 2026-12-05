import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'
import { enrichMovie } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

export async function GET(request) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const { data: items } = await supabase
    .from('watchlist')
    .select('*')
    .eq('user_id', user.id)
    .order('added_at', { ascending: false })
  const result = []
  for (const item of items || []) {
    const { data: movie } = await supabase.from('movies').select('*').eq('id', item.movie_id).single()
    if (movie) {
      await enrichMovie(movie)
      result.push({
        id: item.id,
        watched: !!item.watched,
        added_at: item.added_at,
        movie: movieToApi(movie, { genresList: movie.genres_list }),
      })
    }
  }
  return NextResponse.json({ success: true, items: result })
}
