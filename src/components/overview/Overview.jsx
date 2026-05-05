import { useMemo, useState } from "react";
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
import { A, fDate, formatMoney, MXN, PCT, sumItemsInMxn } from "../../constants";
import {
  CHART_AREA_ANIMATION,
  CHART_AXIS_TICK,
  CHART_EXPENSE,
  CHART_GRID_PROPS,
  CHART_INCOME,
  CHART_PENDING,
  chartActiveDot,
} from "../charts/chartTheme";
import {
  endOfDay,
  getDateRange,
  startOfDay,
  useDashboardData,
} from "../../hooks/useDashboardData";
import { CustomTooltip } from "../charts/CustomTooltip";
import { Badge } from "../ui/Badge";
import { Bar } from "../ui/Bar";
import { StatCard } from "../ui/StatCard";
import "./Overview.css";

const PERIODS = [
  { k: "semana",       l: "Esta semana"   },
  { k: "mes",          l: "Este mes"       },
  { k: "trimestre",    l: "Este trimestre" },
  { k: "anio",         l: "Este año"       },
  { k: "personalizado", l: "Personalizado" },
];

const CHART_SUBTITLE = {
  semana:       "Flujo diario de todos los proyectos",
  mes:          "Flujo semanal del mes actual",
  trimestre:    "Flujo semanal del trimestre actual",
  anio:         "Flujo mensual del año actual",
  personalizado: "Flujo del rango personalizado",
};

export function Overview({ projects, onSelect }) {
  const [periodo, setPeriodo] = useState("mes");
  const [customRange, setCustomRange] = useState({ desde: "", hasta: "" });
  /** Panel de detalle bajo las tarjetas: facturas o tareas pendientes (todos los proyectos). */
  const [detailView, setDetailView] = useState(null);

  // Resolve the active date range once — used by every calculation via the hook.
  const dateRange = useMemo(() => {
    if (periodo !== "personalizado") return getDateRange(periodo);
    if (!customRange.desde || !customRange.hasta) return { desde: null, hasta: null };
    // Parse as local midnight (T00:00:00) to avoid UTC-midnight timezone issues.
    const start = startOfDay(new Date(`${customRange.desde}T00:00:00`));
    const end   = endOfDay(new Date(`${customRange.hasta}T00:00:00`));
    return start <= end
      ? { desde: start, hasta: end }
      : { desde: end,   hasta: start };
  }, [periodo, customRange]);

  // Single source of truth: all numbers come from this hook.
  const {
    proyectosFiltrados,
    proyectosActivos,
    overviewTotalCobrado,
    overviewTotalGastado,
    overviewPorCobrar,
    overviewFlujoNeto,
    overviewTotalPresupActivos,
    overviewTareasPendientes,
    todasFacturasPendientes,
    chartData,
    chartNoDataInPeriod,
    annualReport,
  } = useDashboardData(projects, dateRange, periodo);

  const toggleDetail = (key) => {
    setDetailView((v) => (v === key ? null : key));
  };

  const exportAnnualReport = () => {
    const payload = {
      year: annualReport.year,
      range: annualReport.subtitle,
      stats: {
        proyectosIniciados:    annualReport.proyectosIniciados,
        proyectosTerminados:   annualReport.proyectosTerminados,
        ingresoBrutoTotal:     annualReport.ingresoBrutoTotal,
        gananciaBrutaEstimada: annualReport.gananciaBrutaEstimada,
      },
      projects: annualReport.rows,
      totals:   annualReport.totals,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url  = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reporte-anual-${annualReport.year}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overview">
      <section>
        <h2 className="section-title">Resumen general</h2>

        {/* ── Period filter pills ── */}
        <div className="overview__filters">
          {PERIODS.map((p) => (
            <button
              key={p.k}
              className={`overview__filter-pill ${periodo === p.k ? "is-active" : ""}`}
              onClick={() => setPeriodo(p.k)}
              type="button"
            >
              {p.l}
            </button>
          ))}
        </div>

        {periodo === "personalizado" && (
          <div className="overview__custom-range">
            <label>
              Desde
              <input
                type="date"
                value={customRange.desde}
                onChange={(e) => setCustomRange((r) => ({ ...r, desde: e.target.value }))}
              />
            </label>
            <label>
              Hasta
              <input
                type="date"
                value={customRange.hasta}
                onChange={(e) => setCustomRange((r) => ({ ...r, hasta: e.target.value }))}
              />
            </label>
          </div>
        )}

        {/* ── Tarjetas globales: proyectos activos, sin filtro de periodo ── */}
        <div className="stat-grid">
          <StatCard
            label="Ingresos cobrados"
            value={MXN(overviewTotalCobrado)}
            sub={`${PCT(overviewTotalCobrado, overviewTotalPresupActivos)}% del presupuesto activo`}
            color="#15803D"
            accent="#15803D"
          />
          <StatCard
            label="Total gastado"
            value={MXN(overviewTotalGastado)}
            sub={`${PCT(overviewTotalGastado, overviewTotalPresupActivos)}% del presupuesto activo`}
            color={A}
            accent={A}
          />
          <StatCard
            label="Por cobrar"
            value={MXN(overviewPorCobrar)}
            sub={`${todasFacturasPendientes.length} facturas · clic para ver`}
            color="#D97706"
            accent="#D97706"
            onClick={() => toggleDetail("facturas")}
            isActive={detailView === "facturas"}
          />
          <StatCard
            label="Flujo neto"
            value={MXN(overviewFlujoNeto)}
            sub="Ingresos cobrados − total gastado"
            color={overviewFlujoNeto >= 0 ? "#15803D" : "#DC2626"}
            accent="#7C3AED"
          />
          <StatCard
            label="Presupuesto total"
            value={MXN(overviewTotalPresupActivos)}
            sub={`${proyectosActivos.length} proyectos activos`}
          />
          <StatCard
            label="Tareas pendientes"
            value={overviewTareasPendientes.length}
            sub="Proyectos activos · clic para ver"
            color="#374151"
            accent="#374151"
            onClick={() => toggleDetail("tareas")}
            isActive={detailView === "tareas"}
          />
        </div>

        {detailView === "facturas" && (
          <section className="panel overview__detail-panel" aria-label="Facturas pendientes">
            <div className="overview__detail-head">
              <h3 className="overview__detail-title">Facturas pendientes</h3>
              <button type="button" className="overview__detail-close" onClick={() => setDetailView(null)}>
                Cerrar
              </button>
            </div>
            <p className="overview__detail-hint">Cobros no marcados como cobrados en todos los proyectos.</p>
            <div className="overview__detail-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Proyecto</th>
                    <th>Cliente</th>
                    <th>Concepto</th>
                    <th>Fecha</th>
                    <th>Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {todasFacturasPendientes.length === 0 && (
                    <tr>
                      <td colSpan={5} className="empty-state">
                        No hay facturas pendientes
                      </td>
                    </tr>
                  )}
                  {todasFacturasPendientes.map((c) => (
                    <tr key={`${c.pid}-${c.id}`}>
                      <td className="overview__invoice-project">
                        <button type="button" className="overview__link-cell" onClick={() => onSelect(c.pid)}>
                          {c.proyecto}
                        </button>
                      </td>
                      <td className="muted">{c.cliente}</td>
                      <td>{c.concepto}</td>
                      <td className="muted">{fDate(c.fecha)}</td>
                      <td className="overview__invoice-total">{formatMoney(c.monto, c.moneda)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {detailView === "tareas" && (
          <section className="panel overview__detail-panel" aria-label="Tareas pendientes">
            <div className="overview__detail-head">
              <h3 className="overview__detail-title">Tareas pendientes</h3>
              <button type="button" className="overview__detail-close" onClick={() => setDetailView(null)}>
                Cerrar
              </button>
            </div>
            <p className="overview__detail-hint">Tareas sin completar en proyectos activos.</p>
            <div className="overview__detail-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tarea</th>
                    <th>Proyecto</th>
                    <th>Cliente</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {overviewTareasPendientes.length === 0 && (
                    <tr>
                      <td colSpan={4} className="empty-state">
                        Sin tareas pendientes
                      </td>
                    </tr>
                  )}
                  {overviewTareasPendientes.map((t) => (
                    <tr key={`${t.pid}-${t.id}`}>
                      <td>
                        <button type="button" className="overview__link-cell" onClick={() => onSelect(t.pid)}>
                          {t.nombre}
                        </button>
                      </td>
                      <td>{t.proyecto}</td>
                      <td className="muted">{t.cliente}</td>
                      <td className="muted">{fDate(t.fecha)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ── Annual summary table (only when "anio" period is active) ── */}
        {periodo === "anio" && (
          <section className="panel overview__annual">
            <div className="overview__annual-head">
              <div>
                <h3>Resumen {annualReport.year}</h3>
                <p>{annualReport.subtitle}</p>
              </div>
              <button type="button" className="overview__annual-export" onClick={exportAnnualReport}>
                ⬇️ Exportar reporte
              </button>
            </div>

            <div className="overview__annual-stats">
              <div className="overview__annual-card">
                <span>Proyectos iniciados</span>
                <strong>{annualReport.proyectosIniciados}</strong>
              </div>
              <div className="overview__annual-card">
                <span>Proyectos terminados</span>
                <strong>{annualReport.proyectosTerminados}</strong>
              </div>
              <div className="overview__annual-card overview__annual-card--positive">
                <span>Ingreso bruto total</span>
                <strong>{annualReport.ingresoBrutoTotalFmt}</strong>
              </div>
              <div className="overview__annual-card overview__annual-card--positive">
                <span>Ganancia bruta estimada</span>
                <strong>{annualReport.gananciaBrutaEstimadaFmt}</strong>
              </div>
            </div>

            <div className="overview__annual-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Proyecto</th>
                    <th>Cliente</th>
                    <th>Presupuesto</th>
                    <th>Gastado</th>
                    <th>Ingreso esperado</th>
                    <th>Cobrado</th>
                    <th>Ganancia est.</th>
                    <th>Margen %</th>
                  </tr>
                </thead>
                <tbody>
                  {annualReport.rows.map((row) => (
                    <tr key={row.id}>
                      <td className="overview__invoice-project">{row.proyecto}</td>
                      <td className="muted">{row.cliente}</td>
                      <td>{MXN(row.presupuesto)}</td>
                      <td>{row.gastadoFmt}</td>
                      <td>{MXN(row.ingresoEsperado)}</td>
                      <td>{row.cobradoFmt}</td>
                      <td>{row.gananciaFmt}</td>
                      <td>{row.margen}%</td>
                    </tr>
                  ))}
                  <tr className="overview__annual-total-row">
                    <td>Total</td>
                    <td>-</td>
                    <td>{MXN(annualReport.totals.presupuesto)}</td>
                    <td>{annualReport.totals.gastadoFmt}</td>
                    <td>{MXN(annualReport.totals.ingresoEsperado)}</td>
                    <td>{annualReport.totals.cobradoFmt}</td>
                    <td>{annualReport.totals.gananciaFmt}</td>
                    <td>{annualReport.totals.margen}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}
      </section>

      {/* ── Gráfico por periodo (filtrado); las tarjetas superiores son acumulado global activo. ── */}
      <section className="panel overview__chart">
        <h2>Ingresos vs Gastos</h2>
        <p>{CHART_SUBTITLE[periodo]}</p>
        <div className="overview__chart-canvas">
          {chartNoDataInPeriod && (
            <div className="overview__chart-empty" aria-live="polite">
              Sin actividad en este período
            </div>
          )}
          <ResponsiveContainer width="100%" height="100%" debounce={50}>
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
              <defs>
                <linearGradient id="dashIngresos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_INCOME} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={CHART_INCOME} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="dashGastos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_EXPENSE} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={CHART_EXPENSE} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="dashPorCobrar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_PENDING} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={CHART_PENDING} stopOpacity={0} />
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
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 12, color: "#999" }} />
              <Area
                type="monotone"
                dataKey="ingresos"
                name="Ingresos cobrados"
                stroke={CHART_INCOME}
                strokeWidth={2}
                fill="url(#dashIngresos)"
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
                fill="url(#dashGastos)"
                dot={false}
                activeDot={chartActiveDot(CHART_EXPENSE)}
                {...CHART_AREA_ANIMATION}
              />
              <Area
                type="monotone"
                dataKey="porCobrar"
                name="Por cobrar"
                stroke={CHART_PENDING}
                strokeWidth={2}
                fill="url(#dashPorCobrar)"
                dot={false}
                activeDot={chartActiveDot(CHART_PENDING)}
                {...CHART_AREA_ANIMATION}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* ── Projects + pending tasks grid ── */}
      <div className="overview__grid">
        <section className="panel panel--overflow">
          <div className="panel__header">
            <span className="panel__title">Proyectos</span>
          </div>
          {proyectosFiltrados.map((p) => (
            <button className="overview-project" key={p.id} onClick={() => onSelect(p.id)}>
              <div className="overview-project__head">
                <div>
                  <div className="overview-project__name">{p.nombre}</div>
                  <div className="overview-project__client">{p.cliente}</div>
                </div>
                <Badge status={p.status} />
              </div>
              <div className="overview-project__progress">
                <Bar value={p.avance} max={100} color="#7C3AED" h={5} />
                <span>{p.avance}%</span>
              </div>
              <div className="overview-project__money">
                <span className="is-income">↑ {MXN(sumItemsInMxn(p._cobrosCobrados))}</span>
                <span className="is-expense">↓ {MXN(sumItemsInMxn(p._gastosFiltrados))}</span>
                <span className="is-pending">⏳ {MXN(sumItemsInMxn(p._cobrosPendientes))}</span>
              </div>
            </button>
          ))}
        </section>

        <section className="panel panel--overflow">
          <div className="overview__tasks-head">
            <span className="panel__title">Tareas pendientes</span>
            <span>{overviewTareasPendientes.length}</span>
          </div>
          <div className="overview__tasks-list">
            {overviewTareasPendientes.slice(0, 12).map((t) => (
              <button className="overview-task" key={`${t.pid}-${t.id}`} onClick={() => onSelect(t.pid)}>
                <div>
                  <span>{t.nombre}</span>
                  <span>📅 {fDate(t.fecha)}</span>
                </div>
                <strong>{t.proyecto}</strong>
              </button>
            ))}
            {overviewTareasPendientes.length === 0 && <div className="empty-state">✅ Sin tareas pendientes</div>}
          </div>
        </section>
      </div>
    </div>
  );
}
