import { useEffect, useState } from 'react'
import { Clapperboard } from 'lucide-react'

/**
 * Affiche un poster de film avec un fallback élégant :
 * - si l'image est absente ou en erreur, un placeholder dégradé
 *   avec l'icône film + les initiales du titre s'affiche à la place.
 */
export default function Poster({ src, alt = '', title = '', className = '', imgClassName = '' }) {
  const [failed, setFailed] = useState(false)

  // Réinitialise l'état d'erreur quand la source change
  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    const initials = (title || alt || '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase()

    return (
      <div className={`poster-fallback ${className}`.trim()} role="img" aria-label={alt || title}>
        {initials ? (
          <span className="poster-fallback-initials">{initials}</span>
        ) : (
          <Clapperboard size={22} />
        )}
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt || title}
      className={imgClassName || className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}
