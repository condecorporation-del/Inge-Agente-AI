import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { amountInMxn } from "../../constants";
import {
  CHART_AREA_ANIMATION,
  CHART_AXIS_TICK,
  CHART_EXPENSE,
  CHART_GRID_PROPS,
  CHART_INCOME,
  chartActiveDot,
} from "./chartTheme";
import { CustomTooltip } from "./CustomTooltip";
import "./ProjectChart.css";

function monthKeyFromDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabelFromKey(key) {
  return new Date(`${key}-01T12:00:00`).toLocaleDateString("es-MX", {
    month: "short",
    year: "2-digit",
  });
}

function buildProjectSeries(gastos, cobros) {
  const monthsMap = {};

  gastos.forEach((g) => {
    const key = g.fecha?.slice(0, 7);
    if (!key) return;
    if (!monthsMap[key]) monthsMap[key] = { periodo: monthLabelFromKey(key), ingresos: 0, gastos: 0 };
    monthsMap[key].gastos += amountInMxn(g.monto, g.moneda);
  });

  cobros.forEach((c) => {
    const key = c.fecha?.slice(0, 7);
    if (!key) return;
    if (!monthsMap[key]) monthsMap[key] = { periodo: monthLabelFromKey(key), ingresos: 0, gastos: 0 };
    if (c.cobrado) monthsMap[key].ingresos += amountInMxn(c.monto, c.moneda);
  });

  const keys = Object.keys(monthsMap).sort();

  if (!keys.length) {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const curr = new Date(now.getFullYear(), now.getMonth(), 1);
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    return [prev, curr, next].map((d) => {
      const key = monthKeyFromDate(d);
      return { periodo: monthLabelFromKey(key), ingresos: 0, gastos: 0 };
    });
  }

  return keys.map((k) => monthsMap[k]);
}

export function ProjectChart({ gastos = [], cobros = [] }) {
  const data = useMemo(() => buildProjectSeries(gastos, cobros), [gastos, cobros]);
  const allZero = data.every((d) => d.ingresos === 0 && d.gastos === 0);

  return (
    <section className="project-chart">
      <div className="project-chart__title">Flujo del proyecto</div>
      <div className="project-chart__subtitle">Historial completo de ingresos y gastos</div>

      <div className="project-chart__canvas">
        {allZero && (
          <div className="project-chart__overlay" aria-live="polite">
            Sin actividad en este período
          </div>
        )}

        <ResponsiveContainer width="100%" height="100%" debounce={50}>
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
            <defs>
              <linearGradient id="projIngresos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_INCOME} stopOpacity={0.4} />
                <stop offset="100%" stopColor={CHART_INCOME} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="projGastos" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_EXPENSE} stopOpacity={0.4} />
                <stop offset="100%" stopColor={CHART_EXPENSE} stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid {...CHART_GRID_PROPS} />
            <XAxis dataKey="periodo" tick={CHART_AXIS_TICK} axisLine={false} tickLine={false} />
            <YAxis
              tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              tick={CHART_AXIS_TICK}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8, color: "#999" }} />
            <Area
              type="monotone"
              dataKey="ingresos"
              name="Ingresos cobrados"
              stroke={CHART_INCOME}
              strokeWidth={2}
              fill="url(#projIngresos)"
              dot={false}
              activeDot={chartActiveDot(CHART_INCOME)}
              {...CHART_AREA_ANIMATION}
            />
            <Area
              type="monotone"
              dataKey="gastos"
              name="Gastos"
              stroke={CHART_EXPENSE}
              strokeWidth={2}
              fill="url(#projGastos)"
              dot={false}
              activeDot={chartActiveDot(CHART_EXPENSE)}
              {...CHART_AREA_ANIMATION}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
