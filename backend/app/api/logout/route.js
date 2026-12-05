import { NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(request) {
  const user = await getUserFromRequest(request)
  if (!user) return NextResponse.json({ success: false, message: 'Non authentifié.' }, { status: 401 })
  return NextResponse.json({ success: true, message: 'Déconnexion réussie.' })
}
