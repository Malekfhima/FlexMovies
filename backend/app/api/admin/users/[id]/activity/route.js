import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireAdmin } from '@/lib/auth'

export async function GET(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireAdmin(user)
  if (err) return err
  const id = params.id
  const { data: target } = await supabase.from('users').select('*').eq('id', id).single()
  if (!target) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const [{ count: rc }, { count: wc }, { count: fc }] = await Promise.all([
    supabase.from('reviews').select('*', { count: 'exact', head: true }).eq('user_id', target.id),
    supabase.from('watchlist').select('*', { count: 'exact', head: true }).eq('user_id', target.id),
    supabase.from('favorites').select('*', { count: 'exact', head: true }).eq('user_id', target.id),
  ])
  const { data: logs } = await supabase.from('admin_activity_logs').select('*').or(`admin_id.eq.${target.id},and(subject_type.eq.user,subject_id.eq.${target.id})`).order('created_at', { ascending: false }).limit(25)
  const { password: _p, ...safe } = target
  return NextResponse.json({
    success: true,
    user: {
      username: target.username,
      email: target.email,
      role: target.role,
      is_active: target.is_active,
      created_at: target.created_at,
      last_login: target.last_login,
      reviews_count: rc || 0,
      watchlist_count: wc || 0,
      favorites_count: fc || 0,
    },
    logs: logs || [],
  })
}
