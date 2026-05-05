import { CHART_EXPENSE, CHART_INCOME, CHART_PENDING } from "../../constants";

/** Grid y ejes (sin tocar lógica de datos). */
export const CHART_GRID_PROPS = {
  strokeDasharray: "3 3",
  stroke: "#f0f0f0",
};

export const CHART_AXIS_TICK = {
  fontSize: 11,
  fill: "#999",
};

/** Animación inicial única (Recharts no repite en loop por defecto). */
export const CHART_AREA_ANIMATION = {
  isAnimationActive: true,
  animationDuration: 800,
  animationEasing: "ease-in-out",
};

/**
 * Punto solo en hover con brillo (glow) acorde al color de la serie.
 * @param {string} fillColor
 */
export function chartActiveDot(fillColor) {
  return {
    r: 7,
    fill: fillColor,
    stroke: "#fff",
    strokeWidth: 2,
    style: {
      filter: `drop-shadow(0 0 6px ${fillColor}) drop-shadow(0 0 12px ${fillColor}88)`,
    },
  };
}

export { CHART_EXPENSE, CHART_INCOME, CHART_PENDING };
