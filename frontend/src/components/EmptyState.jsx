import { Link } from 'react-router-dom'

export default function EmptyState({ icon, title, text, actionLabel, actionTo }) {
  return (
    <div className="empty-state">
      {icon && <div className="icon">{icon}</div>}
      <h3>{title}</h3>
      <p>{text}</p>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="btn btn-primary">
          {actionLabel}
        </Link>
      )}
    </div>
  )
}
