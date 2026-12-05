import { useState } from 'react'
import { Star } from 'lucide-react'

export default function StarInput({ value = 0, onChange, size = 28 }) {
  const [hover, setHover] = useState(0)
  const active = hover || value

  return (
    <span className="stars" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={`star star-input ${i <= active ? 'filled' : ''}`}
          fill={i <= active ? 'currentColor' : 'none'}
          onMouseEnter={() => setHover(i)}
          onClick={() => onChange(i)}
          role="button"
          aria-label={`${i} étoile${i > 1 ? 's' : ''}`}
        />
      ))}
    </span>
  )
}
