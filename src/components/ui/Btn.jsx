import "./Btn.css";

export function Btn({ onClick, children, variant = "primary", small, type = "button" }) {
  return (
    <button
      className={`btn btn--${variant} ${small ? "btn--small" : ""}`}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}
