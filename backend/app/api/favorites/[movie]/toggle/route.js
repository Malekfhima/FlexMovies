import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(request, { params }) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const movieId = params.movie
  const { data: existing } = await supabase.from('favorites').select('*').eq('user_id', user.id).eq('movie_id', movieId).maybeSingle()
  if (existing) {
    await supabase.from('favorites').delete().eq('id', existing.id)
    return NextResponse.json({ success: true, in_favorites: false, message: 'Retiré de vos favoris' })
  }
  await supabase.from('favorites').insert({ user_id: user.id, movie_id: movieId })
  return NextResponse.json({ success: true, in_favorites: true, message: 'Ajouté à vos favoris' })
}
