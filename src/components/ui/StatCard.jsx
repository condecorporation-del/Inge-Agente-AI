import "./StatCard.css";

export function StatCard({ label, value, sub, color = "#111827", accent, onClick, isActive }) {
  const className = [
    "stat-card",
    onClick ? "stat-card--clickable" : "",
    isActive ? "stat-card--active" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const style = { "--stat-color": color, "--stat-accent": accent };

  if (onClick) {
    return (
      <button type="button" className={className} style={style} onClick={onClick}>
        <div className="stat-card__label">{label}</div>
        <div className="stat-card__value">{value}</div>
        {sub && <div className="stat-card__sub">{sub}</div>}
      </button>
    );
  }

  return (
    <div className={className} style={style}>
      <div className="stat-card__label">{label}</div>
      <div className="stat-card__value">{value}</div>
      {sub && <div className="stat-card__sub">{sub}</div>}
    </div>
  );
}
