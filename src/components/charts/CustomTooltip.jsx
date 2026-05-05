import "./CustomTooltip.css";

export function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  const formatMoney = (value) =>
    (Number(value) || 0).toLocaleString("es-MX", {
      style: "currency",
      currency: "MXN",
      maximumFractionDigits: 0,
    });

  return (
    <div className="custom-tooltip">
      <div className="custom-tooltip__label">{label}</div>
      {payload.map((p) => (
        <div className="custom-tooltip__row" key={p.name}>
          <span className="custom-tooltip__dot" style={{ background: p.color }} />
          <span className="custom-tooltip__name">{p.name}:</span>
          <span className="custom-tooltip__value">{formatMoney(p.value)}</span>
        </div>
      ))}
    </div>
  );
}
