import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request, { params }) {
  const id = params.id
  const { data: ep } = await supabase.from('episodes').select('views_count').eq('id', id).single()
  if (!ep) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  const newCount = (ep.views_count || 0) + 1
  await supabase.from('episodes').update({ views_count: newCount }).eq('id', id)
  return NextResponse.json({ success: true, views_count: newCount })
}
