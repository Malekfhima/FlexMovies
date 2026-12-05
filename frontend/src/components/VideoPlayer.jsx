import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, ExternalLink } from 'lucide-react'

const YT_RE = /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/
const VIMEO_RE = /vimeo\.com\/(?:video\/)?(\d+)/
const DIRECT_RE = /\.(mp4|webm|ogg|ogv|m4v|mov)(?:[?#]|$)/i
const HLS_RE = /\.m3u8(?:[?#]|$)/i

/**
 * Détecte le type de lecture à partir de l'URL.
 * - youtube / vimeo → iframe embarqué
 * - .mp4/.webm/… → lecteur HTML5 natif
 * - .m3u8 → flux HLS via hls.js (ou natif sur Safari)
 * - autre (Streamtape, Doodstream…) → tentative d'iframe
 */
const detectVideoKind = (url) => {
  const u = (url || '').trim()
  if (!u) return null
  if (YT_RE.test(u)) return 'youtube'
  if (VIMEO_RE.test(u)) return 'vimeo'
  if (DIRECT_RE.test(u)) return 'direct'
  if (HLS_RE.test(u)) return 'hls'
  return 'iframe'
}

const youTubeEmbed = (url) => {
  const m = url.match(YT_RE)
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0` : null
}

const vimeoEmbed = (url) => {
  const m = url.match(VIMEO_RE)
  return m ? `https://player.vimeo.com/video/${m[1]}?autoplay=1` : null
}

/**
 * Lecteur vidéo intégré au site :
 * contrôles natifs, plein écran, reprise à la position sauvegardée et
 * rapport de progression (pour les épisodes).
 */
export default function VideoPlayer({ src, title, poster, initialPosition = 0, onProgress }) {
  const kind = detectVideoKind(src)
  const videoRef = useRef(null)
  const lastReport = useRef(0)
  const [failed, setFailed] = useState(false)

  // Flux HLS : hls.js pour Chrome/Firefox/Edge, natif sinon (Safari)
  useEffect(() => {
    if (kind !== 'hls' || !videoRef.current) return
    let cancelled = false
    let hls = null

    const canPlayNative = videoRef.current?.canPlayType('application/vnd.apple.mpegurl')
    if (canPlayNative) return

    let retried = false
    import('hls.js').then(({ default: Hls }) => {
      if (cancelled || !Hls.isSupported()) return
      hls = new Hls({ enableWorker: true })
      hls.loadSource(src)
      hls.attachMedia(videoRef.current)
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal) return
        // Une retentative simple avant d'abandonner
        if (!retried && data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          retried = true
          hls.startLoad()
        } else if (!retried && data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          retried = true
          hls.recoverMediaError()
        } else {
          setFailed(true)
        }
      })
    })

    return () => {
      cancelled = true
      hls?.destroy()
    }
  }, [kind, src])

  // Lecture native : reprise à la position + rapport de progression
  useEffect(() => {
    const v = videoRef.current
    if (!v || (kind !== 'direct' && kind !== 'hls')) return

    if (initialPosition > 5) v.currentTime = initialPosition

    const report = (completed = false, force = false) => {
      const now = Date.now()
      if (!completed && !force && now - lastReport.current < 5000) return
      lastReport.current = now
      onProgress?.({
        position_seconds: Math.floor(v.currentTime || 0),
        duration_seconds: Number.isFinite(v.duration) ? Math.floor(v.duration) : null,
        completed,
      })
    }

    // La pause force la sauvegarde (le throttle ne s'applique qu'au timeupdate)
    const onPause = () => report(false, true)
    const onEnded = () => report(true)
    const onTime = () => report(false)

    v.addEventListener('timeupdate', onTime)
    v.addEventListener('pause', onPause)
    v.addEventListener('ended', onEnded)

    return () => {
      // Sauvegarde la position finale quand le lecteur se ferme
      if (!v.paused && !v.ended) report(false, true)
      v.removeEventListener('timeupdate', onTime)
      v.removeEventListener('pause', onPause)
      v.removeEventListener('ended', onEnded)
    }
  }, [kind, src, initialPosition, onProgress])

  // Échec de chargement → fallback avec lien externe
  if (failed) {
    return (
      <div className="video-fallback">
        <AlertTriangle size={28} />
        <strong>Impossible de lire la vidéo directement.</strong>
        <p className="muted">Le lien peut être protégé ou l'hébergeur peut bloquer la lecture intégrée.</p>
        <a href={src} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
          <ExternalLink size={14} /> Ouvrir dans un nouvel onglet
        </a>
      </div>
    )
  }

  // YouTube / Vimeo → iframe embarqué
  if (kind === 'youtube' || kind === 'vimeo') {
    const embed = kind === 'youtube' ? youTubeEmbed(src) : vimeoEmbed(src)
    return (
      <div className="video-frame-wrap">
        {embed && (
          <iframe
            className="video-frame"
            src={embed}
            title={title}
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          />
        )}
        <p className="video-hint">
          <a href={src} target="_blank" rel="noreferrer">
            <ExternalLink size={12} /> Ouvrir sur le site d'origine
          </a>
        </p>
      </div>
    )
  }

  // Fichier direct / HLS → lecteur HTML5 avec contrôles
  if (kind === 'direct' || kind === 'hls') {
    return (
      <video
        ref={videoRef}
        className="video-frame video-native"
        src={kind === 'direct' ? src : undefined}
        poster={poster || undefined}
        controls
        autoPlay
        playsInline
        onError={() => setFailed(true)}
      />
    )
  }

  // Hébergeurs tiers → tentative d'iframe (fonctionne si autorisé)
  return (
    <div className="video-frame-wrap">
      <iframe className="video-frame" src={src} title={title} allowFullScreen allow="autoplay; fullscreen; encrypted-media" />
      <p className="video-hint">
        La lecture dépend de l'hébergeur.{' '}
        <a href={src} target="_blank" rel="noreferrer">
          <ExternalLink size={12} /> Ouvrir dans un nouvel onglet
        </a>
      </p>
    </div>
  )
}
