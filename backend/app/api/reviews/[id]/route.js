import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'

export async function DELETE(request, { params }) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const reviewId = params.id
  const { data: review } = await supabase.from('reviews').select('*').eq('id', reviewId).single()
  if (!review) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const canModerate = ['admin', 'moderateur'].includes(user.role)
  if (review.user_id !== user.id && !canModerate) {
    return NextResponse.json({ success: false, message: 'Action non autorisée.' }, { status: 403 })
  }
  const movieId = review.movie_id
  await supabase.from('reviews').delete().eq('id', reviewId)
  // recalc
  const { data: all } = await supabase.from('reviews').select('rating').eq('movie_id', movieId).eq('is_approved', true)
  const avg = all && all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0
  await supabase.from('movies').update({ rating: Math.round(avg * 10) / 10 }).eq('id', movieId)
  const { data: m } = await supabase.from('movies').select('rating').eq('id', movieId).single()
  return NextResponse.json({ success: true, message: 'Avis supprimé', new_rating: Number(m?.rating || 0) })
}
