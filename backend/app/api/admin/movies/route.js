import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getUserFromRequest, requireModerate } from '@/lib/auth'
import { enrichMovie } from '@/lib/movies'
import { movieToApi } from '@/lib/serialize'

async function syncGenres(movieId, names) {
  // delete existing
  await supabase.from('movie_genres').delete().eq('movie_id', movieId)
  if (!names || !names.length) {
    // update genre text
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

export async function POST(request) {
  const user = await getUserFromRequest(request)
  const err = requireModerate(user)
  if (err) return err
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
  const title = fields.title
  const description = fields.description
  const year = parseInt(fields.year, 10)
  if (!title || !description || !year) {
    return NextResponse.json({ success: false, message: 'Champs requis manquants.' }, { status: 422 })
  }
  const type = fields.type || 'movie'
  let posterPath = fields.poster_url || `https://picsum.photos/seed/${encodeURIComponent(title)}/400/600`
  if (posterFile) {
    const buf = Buffer.from(await posterFile.arrayBuffer())
    const path = `posters/${Date.now()}-${posterFile.name || 'poster'}`
    const { error } = await supabase.storage.from('posters').upload(path, buf, { contentType: posterFile.type, upsert: true })
    if (!error) {
      const { data } = supabase.storage.from('posters').getPublicUrl(path)
      posterPath = data.publicUrl
    }
  }
  const { data: movie, error } = await supabase.from('movies').insert({
    type,
    title,
    description,
    year,
    genre: fields.genre || null,
    duration: fields.duration || null,
    director: fields.director || null,
    cast: fields.cast || null,
    poster_path: posterPath,
    trailer_url: fields.trailer_url || null,
    link: fields.link || null,
    featured: fields.featured === true || fields.featured === 'true' || fields.featured === '1',
  }).select('*').single()
  if (error) return NextResponse.json({ success: false, message: error.message }, { status: 500 })

  if (Array.isArray(fields.genres)) await syncGenres(movie.id, fields.genres)
  if (type === 'series' && Array.isArray(fields.episodes)) await storeEpisodes(movie.id, fields.episodes)

  // activity log
  await supabase.from('admin_activity_logs').insert({
    admin_id: user.id,
    action: 'movie.created',
    subject_type: 'movie',
    subject_id: movie.id,
    description: `${type === 'series' ? 'Série' : 'Film'} « ${movie.title} » créé`,
    meta: { type },
  })

  await enrichMovie(movie)
  return NextResponse.json({
    success: true,
    message: type === 'series' ? 'Série ajoutée avec succès' : 'Film ajouté avec succès',
    movie: movieToApi(movie, { genresList: movie.genres_list }),
  }, { status: 201 })
}
