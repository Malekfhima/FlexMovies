import { supabase } from './supabase.js'

export async function uploadFile(bucket, path, fileBuffer, contentType) {
  const { error } = await supabase.storage.from(bucket).upload(path, fileBuffer, {
    contentType,
    upsert: true,
  })
  if (error) throw error
  const { data } = supabase.storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

export function publicUrl(path) {
  if (!path) return null
  if (/^https?:\/\//.test(path)) return path
  const { data } = supabase.storage.from('public').getPublicUrl(path)
  return data.publicUrl
}
