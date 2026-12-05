import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireAdmin } from '@/lib/auth'

export async function GET(request) {
  const user = await getUserFromRequest(request)
  const err = requireAdmin(user)
  if (err) return err
  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') || '').trim()
  const role = searchParams.get('role')
  const isActive = searchParams.get('is_active')
  const from = searchParams.get('registered_from')
  const to = searchParams.get('registered_to')
  const perPage = Math.min(100, Math.max(1, parseInt(searchParams.get('per_page') || '15', 10)))
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

  let query = supabase.from('users').select('*', { count: 'exact' })
  if (q) query = query.or(`username.ilike.%${q}%,email.ilike.%${q}%`)
  if (role) query = query.eq('role', role)
  if (isActive !== null && isActive !== '') query = query.eq('is_active', isActive === 'true' || isActive === '1')
  if (from) query = query.gte('created_at', from)
  if (to) query = query.lte('created_at', to + 'T23:59:59')
  query = query.order('created_at', { ascending: false })

  const fromIdx = (page - 1) * perPage
  const toIdx = fromIdx + perPage - 1
  const { data, count, error } = await query.range(fromIdx, toIdx)
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })

  // add counts
  const users = []
  for (const u of data || []) {
    const [{ count: rc }, { count: fc }, { count: wc }] = await Promise.all([
      supabase.from('reviews').select('*', { count: 'exact', head: true }).eq('user_id', u.id),
      supabase.from('favorites').select('*', { count: 'exact', head: true }).eq('user_id', u.id),
      supabase.from('watchlist').select('*', { count: 'exact', head: true }).eq('user_id', u.id),
    ])
    const { password: _p, ...safe } = u
    users.push({ ...safe, avatar_url: u.avatar, reviews_count: rc || 0, favorites_count: fc || 0, watchlist_count: wc || 0 })
  }

  return NextResponse.json({
    success: true,
    users: {
      data: users,
      current_page: page,
      per_page: perPage,
      total: count || users.length,
      last_page: Math.max(1, Math.ceil((count || users.length) / perPage)),
      meta: { current_page: page, per_page: perPage, total: count || users.length, last_page: Math.max(1, Math.ceil((count || users.length) / perPage)) },
    },
  })
}
