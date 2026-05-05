import { A, PCT } from "../../constants";
import "./Bar.css";

export function Bar({ value, max, color = A, h = 8 }) {
  return (
    <div className="bar" style={{ "--bar-height": `${h}px` }}>
      <div
        className="bar__fill"
        style={{
          "--bar-color": color,
          width: `${Math.min(100, PCT(value, max || 1))}%`,
        }}
      />
    </div>
  );
}
