import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'

export async function PUT(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const id = params.id
  const { data: season } = await supabase.from('seasons').select('*').eq('id', id).single()
  if (!season) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const body = await request.json()
  const number = parseInt(body.number, 10)
  const title = body.title || null
  // uniqueness check
  const { data: dup } = await supabase.from('seasons').select('id').eq('movie_id', season.movie_id).eq('number', number).neq('id', id).maybeSingle()
  if (dup) return NextResponse.json({ success: false, message: 'Numéro déjà utilisé.' }, { status: 422 })
  const { data: updated, error } = await supabase.from('seasons').update({ number, title }).eq('id', id).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
  const { data: movie } = await supabase.from('movies').select('title').eq('id', season.movie_id).single()
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id, action: 'season.updated', subject_type: 'season', subject_id: updated.id,
    description: `Saison ${updated.number} modifiée (série « ${movie?.title} »)`,
  })
  const { data: eps } = await supabase.from('episodes').select('*').eq('season_id', updated.id).order('number')
  return NextResponse.json({ success: true, message: 'Saison mise à jour', season: { ...updated, episodes_count: (eps || []).length, episodes: (eps || []).map((e) => ({ ...e, thumbnail_url: e.thumbnail_path })) } })
}

export async function DELETE(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const id = params.id
  const { data: season } = await supabase.from('seasons').select('*').eq('id', id).single()
  if (!season) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const { data: movie } = await supabase.from('movies').select('title').eq('id', season.movie_id).single()
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id, action: 'season.deleted', subject_type: 'season', subject_id: season.id,
    description: `Saison ${season.number} supprimée (série « ${movie?.title} »)`,
  })
  await supabase.from('seasons').delete().eq('id', id)
  return NextResponse.json({ success: true, message: 'Saison supprimée' })
}
