import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireAdmin } from '@/lib/auth'

export async function POST(request) {
  const user = await getUserFromRequest(request)
  const err = requireAdmin(user)
  if (err) return err
  const body = await request.json()
  const ids = body.ids || []
  const action = body.action
  const role = body.role
  if (!ids.length) return NextResponse.json({ success: false, message: 'Aucun utilisateur sélectionné.' }, { status: 422 })
  const { data: targets } = await supabase.from('users').select('*').in('id', ids)
  let count = 0
  for (const t of targets || []) {
    if (t.id === user.id) continue
    if (action === 'activate') {
      await supabase.from('users').update({ is_active: true }).eq('id', t.id)
      count++
    } else if (action === 'deactivate') {
      await supabase.from('users').update({ is_active: false }).eq('id', t.id)
      await supabase.from('admin_activity_logs').insert({ admin_id: user.id, action: 'user.deactivated', subject_type: 'user', subject_id: t.id, description: `Compte « ${t.username} » désactivé` })
      count++
    } else if (action === 'role' && t.role !== role) {
      await supabase.from('admin_activity_logs').insert({ admin_id: user.id, action: 'user.role_changed', subject_type: 'user', subject_id: t.id, description: `Rôle de « ${t.username} » : ${t.role} → ${role}`, meta: { old_role: t.role, new_role: role } })
      await supabase.from('users').update({ role }).eq('id', t.id)
      count++
    }
  }
  return NextResponse.json({ success: true, message: `Mise à jour appliquée à ${count} utilisateur(s)` })
}
