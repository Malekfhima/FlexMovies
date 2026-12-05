import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'

export async function GET(request) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const [{ count: rc }, { count: fc }, { count: wc }] = await Promise.all([
    supabase.from('reviews').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase.from('favorites').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    supabase.from('watchlist').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
  ])
  const { password: _p, ...safe } = user
  return NextResponse.json({ success: true, user: { ...safe, avatar_url: user.avatar, reviews_count: rc, favorites_count: fc, watchlist_count: wc } })
}
