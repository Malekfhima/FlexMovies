export function MovieGridSkeleton({ count = 8 }) {
  return (
    <div className="movies-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton skeleton-card" />
      ))}
    </div>
  )
}

export function RowSkeleton({ count = 6 }) {
  return (
    <div className="row-scroller">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton skeleton-card" style={{ flex: '0 0 175px' }} />
      ))}
    </div>
  )
}

export function Spinner() {
  return <div className="spinner" />
}
