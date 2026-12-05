import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { enrichMovies } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

export async function GET() {
  const { data } = await supabase.from('movies').select('*').eq('type', 'series').order('created_at', { ascending: false }).limit(8)
  await enrichMovies(data || [])
  const movies = (data || []).map((m) => movieToApi(m, { genresList: m.genres_list }))
  return NextResponse.json({ success: true, movies })
}
