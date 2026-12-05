import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'

export async function POST(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const movieId = params.movie
  const { data: movie } = await supabase.from('movies').select('type,title').eq('id', movieId).single()
  if (!movie || movie.type !== 'series') return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const body = await request.json()
  const number = parseInt(body.number, 10)
  const title = body.title || null
  // uniqueness
  const { data: existing } = await supabase.from('seasons').select('id').eq('movie_id', movieId).eq('number', number).maybeSingle()
  if (existing) return NextResponse.json({ success: false, message: 'Saison déjà existante.' }, { status: 422 })
  const { data: season, error } = await supabase.from('seasons').insert({ movie_id: movieId, number, title }).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id, action: 'season.created', subject_type: 'season', subject_id: season.id,
    description: `Saison ${season.number} ajoutée à « ${movie.title} »`,
  })
  // load episodes
  const { data: eps } = await supabase.from('episodes').select('*').eq('season_id', season.id).order('number')
  return NextResponse.json({ success: true, message: `Saison ${season.number} ajoutée`, season: { ...season, episodes_count: (eps || []).length, episodes: (eps || []).map((e) => ({ ...e, thumbnail_url: e.thumbnail_path })) } }, { status: 201 })
}
