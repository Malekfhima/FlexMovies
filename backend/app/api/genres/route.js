import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const { data: genres } = await supabase.from('genres').select('*').order('name')
  const result = []
  for (const g of genres || []) {
    const { data: links } = await supabase.from('movie_genres').select('movie_id').eq('genre_id', g.id)
    const ids = (links || []).map((l) => l.movie_id)
    let total = ids.length
    let movies = 0
    if (ids.length) {
      const { count: mc } = await supabase.from('movies').select('*', { count: 'exact', head: true }).in('id', ids).eq('type', 'movie')
      movies = mc || 0
    }
    result.push({ ...g, total_count: total, movies_count: movies })
  }
  return NextResponse.json({ success: true, genres: result })
}
