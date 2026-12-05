import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'

function shapeReview(r) {
  return {
    ...r,
    user: r.users ? { id: r.users.id, username: r.users.username, avatar: r.users.avatar, avatar_url: r.users.avatar } : null,
  }
}

export async function GET(request, { params }) {
  const movieId = params.id
  const page = 1
  const perPage = 10
  const { data, count } = await supabase
    .from('reviews')
    .select('*, users(id,username,avatar)', { count: 'exact' })
    .eq('movie_id', movieId)
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
    .range(0, perPage - 1)
  const reviews = (data || []).map(shapeReview)
  return NextResponse.json({
    success: true,
    reviews: { data: reviews, meta: { total: count || reviews.length, last_page: 1 } },
  })
}

export async function POST(request, { params }) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const movieId = params.id
  const body = await request.json()
  const rating = parseInt(body.rating, 10)
  const content = body.content || null
  if (!rating || rating < 1 || rating > 5) {
    return NextResponse.json({ success: false, message: 'Note invalide.' }, { status: 422 })
  }
  // upsert
  const { data: existing } = await supabase
    .from('reviews')
    .select('id')
    .eq('user_id', user.id)
    .eq('movie_id', movieId)
    .maybeSingle()
  let review
  if (existing) {
    const { data, error } = await supabase
      .from('reviews')
      .update({ rating, content, is_approved: true })
      .eq('id', existing.id)
      .select('*, users(id,username,avatar)')
      .single()
    if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
    review = shapeReview(data)
  } else {
    const { data, error } = await supabase
      .from('reviews')
      .insert({ user_id: user.id, movie_id: movieId, rating, content, is_approved: true })
      .select('*, users(id,username,avatar)')
      .single()
    if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
    review = shapeReview(data)
  }
  // recalc rating
  const { data: all } = await supabase.from('reviews').select('rating').eq('movie_id', movieId).eq('is_approved', true)
  const avg = all && all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0
  await supabase.from('movies').update({ rating: Math.round(avg * 10) / 10 }).eq('id', movieId)
  const { data: m } = await supabase.from('movies').select('rating').eq('id', movieId).single()
  return NextResponse.json({ success: true, message: 'Votre avis a été enregistré. Merci !', review, new_rating: Number(m?.rating || 0) }, { status: 201 })
}
