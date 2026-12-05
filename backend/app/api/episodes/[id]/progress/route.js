import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'

export async function PUT(request, { params }) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const episodeId = params.id
  const body = await request.json()
  const position = parseInt(body.position_seconds, 10) || 0
  const duration = body.duration_seconds != null ? parseInt(body.duration_seconds, 10) : null
  const completed = body.completed != null ? !!body.completed : (duration !== null && position >= Math.floor(duration * 0.95))
  const { data: existing } = await supabase.from('episode_progress').select('id').eq('user_id', user.id).eq('episode_id', episodeId).maybeSingle()
  let row
  if (existing) {
    const { data } = await supabase.from('episode_progress').update({ position_seconds: position, duration_seconds: duration, completed }).eq('id', existing.id).select('*').single()
    row = data
  } else {
    const { data } = await supabase.from('episode_progress').insert({ user_id: user.id, episode_id: episodeId, position_seconds: position, duration_seconds: duration, completed }).select('*').single()
    row = data
  }
  return NextResponse.json({
    success: true,
    message: 'Progression enregistrée',
    progress: {
      episode_id: row.episode_id,
      position_seconds: row.position_seconds,
      completed: row.completed,
      updated_at: row.updated_at,
    },
  })
}

export async function DELETE(request, { params }) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const episodeId = params.id
  await supabase.from('episode_progress').delete().eq('user_id', user.id).eq('episode_id', episodeId)
  return NextResponse.json({ success: true, message: 'Progression réinitialisée' })
}
