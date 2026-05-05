import "./Inp.css";

export function Inp({ label, className = "", ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field__label">{label}</span>}
      <input {...props} className={`field__control ${props.className ?? ""}`} />
    </label>
  );
}
