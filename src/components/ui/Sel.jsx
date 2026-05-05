import "./Inp.css";
import "./Sel.css";

export function Sel({ label, children, className = "", ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field__label">{label}</span>}
      <select {...props} className="field__control select-control">
        {children}
      </select>
    </label>
  );
}
