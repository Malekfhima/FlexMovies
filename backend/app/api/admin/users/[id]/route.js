import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireAdmin, hashPassword } from '@/lib/auth'

export async function PUT(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireAdmin(user)
  if (err) return err
  const id = params.id
  const { data: target } = await supabase.from('users').select('*').eq('id', id).single()
  if (!target) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const body = await request.json()
  const username = body.username
  const email = body.email
  const role = body.role
  const isActive = body.is_active
  const password = body.password
  // uniqueness
  if (username && username !== target.username) {
    const { data: dup } = await supabase.from('users').select('id').eq('username', username).neq('id', id).maybeSingle()
    if (dup) return NextResponse.json({ success: false, message: 'Username déjà utilisé.' }, { status: 422 })
  }
  if (email && email !== target.email) {
    const { data: dup } = await supabase.from('users').select('id').eq('email', email).neq('id', id).maybeSingle()
    if (dup) return NextResponse.json({ success: false, message: 'Email déjà utilisé.' }, { status: 422 })
  }
  const updates = {}
  if (username) updates.username = username
  if (email) updates.email = email
  if (role) updates.role = role
  if (isActive !== undefined) updates.is_active = !!isActive
  if (password) updates.password = await hashPassword(password)

  // role change log
  if (role && role !== target.role) {
    await supabase.from('admin_activity_logs').insert({
      admin_id: user.id, action: 'user.role_changed', subject_type: 'user', subject_id: target.id,
      description: `Rôle de « ${target.username} » : ${target.role} → ${role}`,
      meta: { old_role: target.role, new_role: role },
    })
  }

  const { data: updated, error } = await supabase.from('users').update(updates).eq('id', id).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })

  // counts
  const [{ count: rc }, { count: fc }, { count: wc }] = await Promise.all([
    supabase.from('reviews').select('*', { count: 'exact', head: true }).eq('user_id', updated.id),
    supabase.from('favorites').select('*', { count: 'exact', head: true }).eq('user_id', updated.id),
    supabase.from('watchlist').select('*', { count: 'exact', head: true }).eq('user_id', updated.id),
  ])
  const { password: _p, ...safe } = updated
  return NextResponse.json({
    success: true,
    message: 'Utilisateur mis à jour',
    user: { ...safe, avatar_url: updated.avatar, reviews_count: rc || 0, favorites_count: fc || 0, watchlist_count: wc || 0 },
  })
}

export async function DELETE(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireAdmin(user)
  if (err) return err
  const id = params.id
  const { data: target } = await supabase.from('users').select('*').eq('id', id).single()
  if (!target) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  if (target.id === user.id) {
    return NextResponse.json({ success: false, message: 'Vous ne pouvez pas supprimer votre propre compte.' }, { status: 422 })
  }
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id, action: 'user.deleted', subject_type: 'user', subject_id: target.id,
    description: `Compte « ${target.username} » (${target.email}) supprimé`,
  })
  await supabase.from('users').delete().eq('id', id)
  return NextResponse.json({ success: true, message: 'Utilisateur supprimé' })
}
