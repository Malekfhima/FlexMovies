import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(request, { params }) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const movieId = params.movie
  const { data: item } = await supabase.from('watchlist').select('*').eq('user_id', user.id).eq('movie_id', movieId).maybeSingle()
  let row = item
  if (!row) {
    const { data } = await supabase.from('watchlist').insert({ user_id: user.id, movie_id: movieId }).select('*').single()
    row = data
  }
  const newWatched = !row.watched
  await supabase.from('watchlist').update({ watched: newWatched }).eq('id', row.id)
  return NextResponse.json({ success: true, watched: newWatched, message: newWatched ? 'Marqué comme vu' : 'Marqué comme à voir' })
}
