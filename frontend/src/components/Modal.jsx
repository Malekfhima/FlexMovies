import { useEffect, useId } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

/**
 * Modal générique (utilisé par l'admin et les pages publiques).
 *
 * IMPORTANT : le modal est rendu via createPortal(document.body), donc en
 * dehors de l'arbre DOM de la page. C'est indispensable : si le modal reste
 * imbriqué dans un conteneur qui a une propriété `transform` active
 * (ex : .page-enter { animation: pageIn … } qui se termine sur
 * `transform: translateY(0)`), cet ancêtre devient le "containing block"
 * du `position: fixed` du modal — le modal se retrouve alors positionné
 * par rapport à ce petit conteneur au lieu du viewport entier, ce qui
 * provoque un modal tronqué / mal centré / avec le footer qui déborde.
 */
export default function Modal({ open, onClose, title, children, footer, wide, className = '' }) {
  const titleId = useId()

  // Empêche le scroll du body pendant que le modal est ouvert
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  // Fermeture avec la touche Échap
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleBackdropClick = (e) => {
    // Ferme uniquement si le clic est sur le fond, pas sur le contenu du modal
    if (e.target === e.currentTarget) onClose?.()
  }

  return createPortal(
    <div className="modal-backdrop" onMouseDown={handleBackdropClick}>
      <div
        className={`modal ${wide ? 'modal-trailer' : ''} ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        {...(title ? { 'aria-labelledby': titleId } : { 'aria-label': 'Fenêtre' })}
      >
        <div className="modal-head">
          {title ? <h3 id={titleId}>{title}</h3> : <span />}
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fermer">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">{children}</div>

        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
