import { A, AB, AL, CAT_C, CATS, MXN, PCT, sumItemsInMxn } from "../../../constants";
import { ProjectChart } from "../../charts/ProjectChart";
import { Bar } from "../../ui/Bar";
import { StatCard } from "../../ui/StatCard";
import "./ResumenTab.css";

export function ResumenTab({ p }) {
  const cobradoItems = p.cobros.filter((c) => c.cobrado);
  const gastoMxn = sumItemsInMxn(p.gastos);
  const cobradoMxn = sumItemsInMxn(cobradoItems);
  /** Dinero en caja: cobrado − gastado (equivalente MXN). */
  const disponible = cobradoMxn - gastoMxn;
  /** Lo que falta que pague el cliente vs presupuesto. */
  const porCobrarMxn = p.presupuesto - cobradoMxn;
  const ganancia = p.presupuesto - gastoMxn;
  const pctG = PCT(gastoMxn, p.presupuesto);
  const pctMargen = PCT(ganancia, p.presupuesto);

  const catTotals = Object.entries(CATS)
    .map(([k, l]) => {
      const items = p.gastos.filter((g) => g.cat === k);
      const total = sumItemsInMxn(items);
      return { k, l, total, display: MXN(total) };
    })
    .filter((c) => c.total > 0);

  return (
    <div className="resumen-tab">
      <div className="stat-grid resumen-tab__stats">
        <StatCard label="Presupuesto" value={MXN(p.presupuesto)} />
        <StatCard label="Cobrado" value={MXN(cobradoMxn)} color="#15803D" />
        <StatCard label="Total gastado" value={MXN(gastoMxn)} sub={`${pctG}% ejecutado`} color={pctG > 90 ? "#DC2626" : "#111827"} />
        <StatCard label="Disponible" value={MXN(disponible)} color={disponible < 0 ? "#DC2626" : "#15803D"} />
        <StatCard label="Por cobrar" value={MXN(porCobrarMxn)} color="#D97706" />
        <StatCard label="Ganancia bruta est." value={MXN(ganancia)} sub={`${pctMargen}% margen`} color={ganancia > 0 ? "#15803D" : "#DC2626"} />
      </div>

      <ProjectChart gastos={p.gastos} cobros={p.cobros} />

      <section className="panel resumen-tab__indicators">
        <div className="resumen-tab__panel-title">Indicadores</div>
        {[
          { l: "Gasto vs presupuesto", v: gastoMxn, m: p.presupuesto, c: pctG > 90 ? "#DC2626" : A },
          { l: "Cobrado vs presupuesto", v: cobradoMxn, m: p.presupuesto, c: "#15803D" },
          { l: "Avance de obra", v: p.avance, m: 100, c: "#7C3AED", raw: true },
        ].map((r) => (
          <div className="resumen-tab__indicator" key={r.l}>
            <span>{r.l}</span>
            <Bar value={r.v} max={r.m} color={r.c} />
            <strong>{r.raw ? r.v : PCT(r.v, r.m)}%</strong>
          </div>
        ))}
      </section>

      {catTotals.length > 0 && (
        <section className="panel resumen-tab__categories">
          <div className="resumen-tab__panel-title">Gasto por categoría</div>
          {catTotals.map((c) => (
            <div className="resumen-tab__category" key={c.k}>
              <span style={{ color: CAT_C[c.k] }}>{c.l}</span>
              <Bar value={c.total} max={gastoMxn} color={CAT_C[c.k]} />
              <strong>{c.display}</strong>
            </div>
          ))}
        </section>
      )}

      {p.notas && (
        <div className="resumen-tab__notes" style={{ background: AL, borderColor: `${A}30`, color: AB }}>
          📋 {p.notas}
        </div>
      )}
    </div>
  );
}
