import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'

export async function PUT(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const id = params.id
  const { data: episode } = await supabase.from('episodes').select('*').eq('id', id).single()
  if (!episode) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const body = await request.json()
  const number = parseInt(body.number, 10)
  const title = body.title
  const { data: dup } = await supabase.from('episodes').select('id').eq('season_id', episode.season_id).eq('number', number).neq('id', id).maybeSingle()
  if (dup) return NextResponse.json({ success: false, message: 'Numéro déjà utilisé.' }, { status: 422 })
  const updates = {
    number,
    title,
    description: body.description ?? episode.description,
    duration: body.duration ?? episode.duration,
    link: body.link ?? episode.link,
    thumbnail_path: body.thumbnail_url ?? episode.thumbnail_path,
  }
  const { data: updated, error } = await supabase.from('episodes').update(updates).eq('id', id).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id, action: 'episode.updated', subject_type: 'episode', subject_id: updated.id,
    description: `Épisode ${updated.number} « ${updated.title} » modifié`,
  })
  return NextResponse.json({ success: true, message: 'Épisode mis à jour', episode: { ...updated, thumbnail_url: updated.thumbnail_path } })
}

export async function DELETE(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const id = params.id
  const { data: episode } = await supabase.from('episodes').select('*').eq('id', id).single()
  if (!episode) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id, action: 'episode.deleted', subject_type: 'episode', subject_id: episode.id,
    description: `Épisode ${episode.number} « ${episode.title} » supprimé`,
  })
  await supabase.from('episodes').delete().eq('id', id)
  return NextResponse.json({ success: true, message: 'Épisode supprimé' })
}
