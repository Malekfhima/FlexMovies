import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { hashPassword, signToken } from '@/lib/auth'

export async function POST(request) {
  const body = await request.json()
  const { username, email, password } = body || {}
  if (!username || !email || !password) {
    return NextResponse.json({ success: false, message: 'Champs requis manquants.' }, { status: 422 })
  }
  if (username.length < 3 || username.length > 50) {
    return NextResponse.json({ success: false, message: 'Username invalide.' }, { status: 422 })
  }
  if (password.length < 6) {
    return NextResponse.json({ success: false, message: 'Mot de passe trop court.' }, { status: 422 })
  }
  // uniqueness
  const { data: existing } = await supabase.from('users').select('id').or(`username.eq.${username},email.eq.${email}`).limit(1)
  if (existing && existing.length) {
    return NextResponse.json({ success: false, message: 'Utilisateur déjà existant.' }, { status: 422 })
  }
  const hashed = await hashPassword(password)
  const { data: user, error } = await supabase
    .from('users')
    .insert({ username, email, password: hashed, role: 'spectateur' })
    .select('*')
    .single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
  const token = await signToken(user)
  const { password: _p, ...safe } = user
  return NextResponse.json({ success: true, message: 'Inscription réussie, bienvenue !', token, user: { ...safe, avatar_url: user.avatar } }, { status: 201 })
}
