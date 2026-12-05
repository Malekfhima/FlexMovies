import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'
import { supabase } from './supabase.js'

const secret = () => new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-change-me')

export async function hashPassword(password) {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash)
}

export async function signToken(user) {
  return new SignJWT({ sub: String(user.id), role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret())
}

export async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, secret())
    return payload
  } catch {
    return null
  }
}

export async function getUserFromRequest(request) {
  const auth = request.headers.get('authorization') || ''
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null
  if (!token) return null
  const payload = await verifyToken(token)
  if (!payload?.sub) return null
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', payload.sub)
    .single()
  if (error || !data) return null
  if (!data.is_active) return null
  return data
}

export function requireAuth(user) {
  if (!user) return Response.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  return null
}

export function requireModerate(user) {
  if (!user) return Response.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  if (!['admin', 'moderateur'].includes(user.role)) return Response.json({ success: false, message: 'Accès refusé.' }, { status: 403 })
  return null
}

export function requireAdmin(user) {
  if (!user) return Response.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  if (user.role !== 'admin') return Response.json({ success: false, message: 'Accès refusé.' }, { status: 403 })
  return null
}
