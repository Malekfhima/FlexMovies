import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { verifyPassword, signToken } from '@/lib/auth'

export async function POST(request) {
  const body = await request.json()
  const { username, password } = body || {}
  if (!username || !password) {
    return NextResponse.json({ success: false, message: 'Identifiants requis.' }, { status: 422 })
  }
  const { data: user } = await supabase
    .from('users')
    .select('*')
    .or(`username.eq.${username},email.eq.${username}`)
    .limit(1)
    .single()
  if (!user || !(await verifyPassword(password, user.password))) {
    return NextResponse.json({ success: false, message: 'Identifiants incorrects. Veuillez réessayer.' }, { status: 401 })
  }
  if (!user.is_active) {
    return NextResponse.json({ success: false, message: 'Ce compte a été désactivé. Contactez un administrateur.' }, { status: 403 })
  }
  await supabase.from('users').update({ last_login: new Date().toISOString() }).eq('id', user.id)
  const token = await signToken(user)
  const { password: _p, ...safe } = user
  return NextResponse.json({ success: true, message: 'Connexion réussie', token, user: { ...safe, avatar_url: user.avatar } })
}
