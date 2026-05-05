import { ST } from "../../constants";
import "./Badge.css";

export function Badge({ status }) {
  const s = ST[status];

  if (!s) return null;

  return (
    <span className="badge" style={{ "--badge-bg": s.bg, "--badge-color": s.c }}>
      {s.l}
    </span>
  );
}
