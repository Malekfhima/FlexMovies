import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'

export async function POST(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const seasonId = params.id
  const { data: season } = await supabase.from('seasons').select('*').eq('id', seasonId).single()
  if (!season) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const body = await request.json()
  const number = parseInt(body.number, 10)
  const title = body.title
  if (!title) return NextResponse.json({ success: false, message: 'Titre requis.' }, { status: 422 })
  const { data: dup } = await supabase.from('episodes').select('id').eq('season_id', seasonId).eq('number', number).maybeSingle()
  if (dup) return NextResponse.json({ success: false, message: 'Numéro déjà utilisé.' }, { status: 422 })
  const { data: episode, error } = await supabase.from('episodes').insert({
    season_id: seasonId,
    number,
    title,
    description: body.description || null,
    duration: body.duration || null,
    link: body.link || null,
    thumbnail_path: body.thumbnail_url || null,
  }).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id, action: 'episode.created', subject_type: 'episode', subject_id: episode.id,
    description: `Épisode ${episode.number} « ${episode.title} » ajouté (saison ${season.number})`,
  })
  return NextResponse.json({ success: true, message: `Épisode ${episode.number} ajouté`, episode: { ...episode, thumbnail_url: episode.thumbnail_path } }, { status: 201 })
}
