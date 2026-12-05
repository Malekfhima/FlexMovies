import { Star } from 'lucide-react'

export default function RatingStars({ value = 0, size = 16 }) {
  return (
    <span className="stars" aria-label={`Note ${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={`star ${i <= Math.round(value) ? 'filled' : ''}`}
          fill={i <= Math.round(value) ? 'currentColor' : 'none'}
        />
      ))}
    </span>
  )
}
