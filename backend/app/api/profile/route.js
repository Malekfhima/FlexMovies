import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest } from '@/lib/auth'
import { hashPassword } from '@/lib/auth'

async function counts(userId) {
  const [{ count: rc }, { count: fc }, { count: wc }] = await Promise.all([
    supabase.from('reviews').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('favorites').select('*', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('watchlist').select('*', { count: 'exact', head: true }).eq('user_id', userId),
  ])
  return { reviews: rc || 0, favorites: fc || 0, watchlist: wc || 0 }
}

export async function GET(request) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const c = await counts(user.id)
  const { password: _p, ...safe } = user
  return NextResponse.json({ success: true, user: { ...safe, avatar_url: user.avatar }, stats: c })
}

export async function PUT(request) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  const contentType = request.headers.get('content-type') || ''
  let username, email, bio, password, avatarFile
  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData()
    username = form.get('username')
    email = form.get('email')
    bio = form.get('bio')
    password = form.get('password')
    avatarFile = form.get('avatar')
  } else {
    const body = await request.json()
    username = body.username
    email = body.email
    bio = body.bio
    password = body.password
  }
  if (!username || !email) {
    return NextResponse.json({ success: false, message: 'Champs requis.' }, { status: 422 })
  }
  // uniqueness
  const { data: u1 } = await supabase.from('users').select('id').eq('username', username).neq('id', user.id).maybeSingle()
  if (u1) return NextResponse.json({ success: false, message: 'Username déjà utilisé.' }, { status: 422 })
  const { data: u2 } = await supabase.from('users').select('id').eq('email', email).neq('id', user.id).maybeSingle()
  if (u2) return NextResponse.json({ success: false, message: 'Email déjà utilisé.' }, { status: 422 })

  const updates = { username, email, bio: bio ?? user.bio }
  if (password) updates.password = await hashPassword(password)
  if (avatarFile && typeof avatarFile !== 'string') {
    const buf = Buffer.from(await avatarFile.arrayBuffer())
    const path = `avatars/${user.id}-${Date.now()}`
    const { error } = await supabase.storage.from('avatars').upload(path, buf, { contentType: avatarFile.type, upsert: true })
    if (!error) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      updates.avatar = data.publicUrl
    }
  }
  const { data: updated, error } = await supabase.from('users').update(updates).eq('id', user.id).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })
  const { password: _p, ...safe } = updated
  return NextResponse.json({ success: true, message: 'Profil mis à jour avec succès', user: { ...safe, avatar_url: updated.avatar } })
}

export async function DELETE(request) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  if (user.role === 'admin') {
    const { count } = await supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', 'admin')
    if ((count || 0) <= 1) {
      return NextResponse.json({ success: false, message: 'Impossible de supprimer le dernier compte administrateur.' }, { status: 422 })
    }
  }
  await supabase.from('users').delete().eq('id', user.id)
  return NextResponse.json({ success: true, message: 'Votre compte a été supprimé. Au revoir !' })
}
