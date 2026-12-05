import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { enrichMovies } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

async function recent(type, limit = 8) {
  const { data } = await supabase.from('movies').select('*').eq('type', type).order('created_at', { ascending: false }).limit(limit)
  await enrichMovies(data || [])
  return (data || []).map((m) => movieToApi(m, { genresList: m.genres_list }))
}

export async function GET() {
  const movies = await recent('movie')
  return NextResponse.json({ success: true, movies })
}
