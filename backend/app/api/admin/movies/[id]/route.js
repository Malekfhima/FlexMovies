import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'
import { enrichMovie } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

async function syncGenres(movieId, names) {
  await supabase.from('movie_genres').delete().eq('movie_id', movieId)
  if (!names || !names.length) {
    await supabase.from('movies').update({ genre: null }).eq('id', movieId)
    return
  }
  const { data: existing } = await supabase.from('genres').select('id,name').in('name', names)
  const map = new Map((existing || []).map((g) => [g.name, g.id]))
  for (const n of names) {
    if (!map.has(n)) {
      const slug = n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const { data } = await supabase.from('genres').insert({ name: n, slug }).select('id').single()
      if (data) map.set(n, data.id)
    }
  }
  const rows = names.map((n) => ({ movie_id: movieId, genre_id: map.get(n) })).filter((r) => r.genre_id)
  if (rows.length) await supabase.from('movie_genres').insert(rows)
  await supabase.from('movies').update({ genre: names.join(', ') }).eq('id', movieId)
}

async function storeEpisodes(movieId, episodes, seasonId) {
  if (!episodes || !episodes.length) return
  let season
  if (seasonId) {
    const { data } = await supabase.from('seasons').select('*').eq('id', seasonId).eq('movie_id', movieId).single()
    season = data
  } else {
    const { data } = await supabase.from('seasons').select('*').eq('movie_id', movieId).order('number', { ascending: false }).limit(1)
    season = data && data[0]
  }
  if (!season) {
    const { data } = await supabase.from('seasons').insert({ movie_id: movieId, number: 1 }).select('*').single()
    season = data
  }
  const rows = episodes.map((e) => ({
    season_id: season.id,
    number: parseInt(e.number, 10),
    title: e.title || `Épisode ${e.number}`,
    description: null,
    duration: e.duration || null,
    link: e.link || null,
    thumbnail_path: e.thumbnail_url || null,
  }))
  await supabase.from('episodes').insert(rows)
}

export async function PUT(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const id = params.id
  const { data: movie } = await supabase.from('movies').select('*').eq('id', id).single()
  if (!movie) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })

  const contentType = request.headers.get('content-type') || ''
  let fields = {}
  let posterFile = null
  if (contentType.includes('multipart/form-data')) {
    const form = await request.formData()
    for (const [k, v] of form.entries()) {
      if (k === 'poster' && typeof v !== 'string') posterFile = v
      else if (k === 'genres' || k === 'episodes') {
        try { fields[k] = JSON.parse(v) } catch { fields[k] = v }
      } else fields[k] = v
    }
  } else {
    fields = await request.json()
  }

  const updates = {
    type: fields.type || movie.type,
    title: fields.title ?? movie.title,
    description: fields.description ?? movie.description,
    year: fields.year ? parseInt(fields.year, 10) : movie.year,
    genre: fields.genre ?? movie.genre,
    duration: fields.duration ?? movie.duration,
    director: fields.director ?? movie.director,
    cast: fields.cast ?? movie.cast,
    trailer_url: fields.trailer_url ?? movie.trailer_url,
    link: fields.link ?? movie.link,
    featured: fields.featured != null ? (fields.featured === true || fields.featured === 'true' || fields.featured === '1') : movie.featured,
  }
  if (posterFile) {
    const buf = Buffer.from(await posterFile.arrayBuffer())
    const path = `posters/${Date.now()}-${posterFile.name || 'poster'}`
    const { error } = await supabase.storage.from('posters').upload(path, buf, { contentType: posterFile.type, upsert: true })
    if (!error) {
      const { data } = supabase.storage.from('posters').getPublicUrl(path)
      updates.poster_path = data.publicUrl
    }
  } else if (fields.poster_url) {
    updates.poster_path = fields.poster_url
  }
  const { data: updated, error } = await supabase.from('movies').update(updates).eq('id', id).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })

  if (Array.isArray(fields.genres)) await syncGenres(updated.id, fields.genres)
  const isSeries = (fields.type || movie.type) === 'series'
  if (isSeries && Array.isArray(fields.episodes)) await storeEpisodes(updated.id, fields.episodes, fields.season_id ? parseInt(fields.season_id, 10) : null)

  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id,
    action: 'movie.updated',
    subject_type: 'movie',
    subject_id: updated.id,
    description: `${isSeries ? 'Série' : 'Film'} « ${updated.title} » modifié`,
    meta: { type: updated.type },
  })

  await enrichMovie(updated)
  return NextResponse.json({
    success: true,
    message: isSeries ? 'Série mise à jour avec succès' : 'Film mis à jour avec succès',
    movie: movieToApi(updated, { genresList: updated.genres_list }),
  })
}

export async function DELETE(request, { params }) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
  const id = params.id
  const { data: movie } = await supabase.from('movies').select('*').eq('id', id).single()
  if (!movie) return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 })
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id,
    action: 'movie.deleted',
    subject_type: 'movie',
    subject_id: movie.id,
    description: `${movie.type === 'series' ? 'Série' : 'Film'} « ${movie.title} » supprimé`,
    meta: { type: movie.type },
  })
  await supabase.from('movies').delete().eq('id', id)
  return NextResponse.json({ success: true, message: 'Film supprimé avec succès' })
}
