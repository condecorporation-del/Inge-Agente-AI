/**
 * useDashboardData — single source of truth for all dashboard calculations.
 *
 * Rules:
 *  - ONE filter function (filtrarPorFecha) used everywhere. No component
 *    performs date filtering on its own.
 *  - chartData is built from the already-filtered per-project data, so it is
 *    guaranteed to match the stat cards numerically.
 *  - Archived projects must be excluded BEFORE calling this hook (pass only
 *    projects where archivado === false).
 *  - gananciaEst = totalCobrado − totalGastado (both period-filtered).
 *    This is the net cash flow for the period and is fully consistent.
 *    We intentionally do NOT use ingreso_esperado here because it is a static
 *    project-level property that does not belong to a specific date range.
 *
 * ─── Seed-data validation reference ─────────────────────────────────────────
 * Run these checks against the SEED data (3 projects, none archived) to verify
 * the hook is correct after any refactor:
 *
 * JANUARY 2025 (desde: 2025-01-01, hasta: 2025-01-31):
 *   García cobros cobrado in Jan: Anticipo 30% $390,000 (2025-01-15)
 *   García gastos in Jan:         Cemento Portland $8,000 (2025-01-20)
 *   Nextel/Bodega: no items in January
 *   → totalCobrado   = $390,000
 *   → totalGastado   = $8,000
 *   → totalPorCobrar = $0        (no pending cobros in Jan)
 *   → gananciaBruta  = $382,000  (390,000 − 8,000)
 *   → tareasPendientes.length = 0  (no pending tasks with fecha in Jan)
 *   → facturasPorCobrar.length = 0
 *
 * FULL YEAR 2025 (anio filter):
 *   García:  gastado=$355,000  cobrado=$650,000  pendiente=$650,000
 *   Nextel:  gastado=$88,000   cobrado=$135,000  pendiente=$315,000
 *   Bodega:  gastado=$112,000  cobrado=$480,000  pendiente=$1,120,000
 *   → totalCobrado    = $1,265,000
 *   → totalGastado    = $555,000
 *   → totalPorCobrar  = $2,085,000
 *   → gananciaBruta   = $710,000  (1,265,000 − 555,000)
 *   → totalPresup     = $2,520,000  (static, not filtered)
 *   → totalIngEsp     = $3,350,000  (static, not filtered)
 *   → tareasPendientes.length = 10
 *   → facturasPorCobrar.length = 7
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { MXN, PCT, amountInMxn, sumItemsInMxn } from "../constants";
import { supabase } from "../lib/supabase.js";

// ─── Date helpers (exported so Overview can use them for range computation) ──

export function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * Compute { desde, hasta } Date objects for a named period.
 * Returns local-midnight-aligned dates so comparisons work correctly.
 */
export function getDateRange(periodo) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  if (periodo === "semana") {
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const desde = new Date(year, month, now.getDate() + diffToMonday);
    const hasta = new Date(desde);
    hasta.setDate(desde.getDate() + 6);
    return { desde: startOfDay(desde), hasta: endOfDay(hasta) };
  }

  if (periodo === "trimestre") {
    const qStart = Math.floor(month / 3) * 3;
    return {
      desde: startOfDay(new Date(year, qStart, 1)),
      hasta: endOfDay(new Date(year, qStart + 3, 0)),
    };
  }

  if (periodo === "anio") {
    return {
      desde: startOfDay(new Date(year, 0, 1)),
      hasta: endOfDay(new Date(year, 11, 31)),
    };
  }

  // default: current month
  return {
    desde: startOfDay(new Date(year, month, 1)),
    hasta: endOfDay(new Date(year, month + 1, 0)),
  };
}

// ─── The single filter function ───────────────────────────────────────────────

/**
 * Filter an array of items by a date-string field falling within [desde, hasta].
 * Parses dates at local noon (T12:00:00) to avoid UTC-midnight timezone edge
 * cases on the first or last day of a range in UTC-6/7 zones.
 *
 * Returns [] when desde or hasta is null (incomplete custom range).
 */
export function filtrarPorFecha(items, desde, hasta, campoFecha) {
  if (!desde || !hasta) return [];
  return items.filter((item) => {
    const raw = item[campoFecha];
    if (!raw) return false;
    const date = new Date(`${raw}T12:00:00`);
    return date >= desde && date <= hasta;
  });
}

// ─── Chart bucketing helpers (private) ───────────────────────────────────────

const WEEKDAY_SHORT_ES = ["Dom", "Lun", "Mar", "Mie", "Jue", "Vie", "Sab"];
const MONTH_SHORT_ES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function daysBetweenInclusive(start, end) {
  const a = startOfDay(start);
  const b = startOfDay(end);
  return Math.floor((b - a) / 86400000) + 1;
}

function fmtWeekdayDay(date) {
  return `${WEEKDAY_SHORT_ES[date.getDay()]} ${date.getDate()}`;
}

function fmtDayMonth(date) {
  return `${date.getDate()} ${MONTH_SHORT_ES[date.getMonth()].toLowerCase()}`;
}

function fmtMonthYearShort(date) {
  return `${MONTH_SHORT_ES[date.getMonth()]} ${String(date.getFullYear()).slice(-2)}`;
}

function weekOfMonthFromDate(date) {
  return Math.floor((date.getDate() - 1) / 7) + 1;
}

function getChartBucket(periodo, rawDate, dateRange) {
  const date = new Date(`${rawDate}T12:00:00`);

  if (periodo === "semana") {
    return {
      key: rawDate,
      label: fmtWeekdayDay(date),
    };
  }

  if (periodo === "mes") {
    const week = weekOfMonthFromDate(date);
    const y = date.getFullYear();
    const m = date.getMonth();
    const start = new Date(y, m, (week - 1) * 7 + 1);
    const end = new Date(y, m, Math.min(week * 7, new Date(y, m + 1, 0).getDate()));
    return {
      key: `${y}-${String(m + 1).padStart(2, "0")}-W${week}`,
      label: `Sem ${week} (${fmtDayMonth(start)}-${fmtDayMonth(end)})`,
    };
  }

  if (periodo === "trimestre" || periodo === "anio") {
    const y = date.getFullYear();
    const m = date.getMonth();
    const key = `${y}-${String(m + 1).padStart(2, "0")}`;
    const label = periodo === "trimestre" ? fmtMonthYearShort(date) : MONTH_SHORT_ES[m];
    return { key, label };
  }

  // personalizado: <=31 días = diario, >31 días = semanal
  const start = dateRange?.desde ? startOfDay(dateRange.desde) : null;
  const end = dateRange?.hasta ? endOfDay(dateRange.hasta) : null;
  if (!start || !end) return { key: "_sin_rango", label: "—" };
  const spanDays = daysBetweenInclusive(start, end);
  if (spanDays <= 31) {
    return { key: rawDate, label: fmtWeekdayDay(date) };
  }
  const idx = Math.floor((startOfDay(date) - start) / 86400000 / 7) + 1;
  const wkStart = shiftDays(start, (idx - 1) * 7);
  const wkEndCandidate = shiftDays(wkStart, 6);
  const wkEnd = wkEndCandidate > end ? end : wkEndCandidate;
  return {
    key: `P-W${idx}`,
    label: `Sem ${idx} (${fmtDayMonth(wkStart)}-${fmtDayMonth(wkEnd)})`,
  };
}

function shiftDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return d;
}

function getDefaultRangeForEmptyCustom() {
  // Keep the chart usable while custom range is incomplete.
  return getDateRange("mes");
}

function buildChartAxisBuckets(periodo, desde, hasta) {
  const buckets = [];
  const seen = new Set();

  /** Rango personalizado sin fechas: eje mínimo, sin mezclar otro periodo. */
  if (periodo === "personalizado" && (!desde || !hasta)) {
    return [{ key: "_sin_rango", periodo: "—" }];
  }

  if (!desde || !hasta) {
    const fallback = getDefaultRangeForEmptyCustom();
    return buildChartAxisBuckets("mes", fallback.desde, fallback.hasta);
  }

  if (periodo === "anio") {
    const y = desde.getFullYear();
    for (let m = 0; m < 12; m++) {
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      buckets.push({
        key,
        label: MONTH_SHORT_ES[m],
      });
    }
    return buckets;
  }

  if (periodo === "semana") {
    const start = startOfDay(desde);
    const end = endOfDay(hasta);
    for (let d = new Date(start); d <= end; d = shiftDays(d, 1)) {
      const raw = d.toISOString().slice(0, 10);
      buckets.push({
        key: raw,
        label: fmtWeekdayDay(d),
      });
    }
    return buckets;
  }

  if (periodo === "mes") {
    const y = desde.getFullYear();
    const m = desde.getMonth();
    const lastDay = new Date(y, m + 1, 0).getDate();
    const weeks = Math.ceil(lastDay / 7);
    for (let w = 1; w <= weeks; w++) {
      const start = new Date(y, m, (w - 1) * 7 + 1);
      const end = new Date(y, m, Math.min(w * 7, lastDay));
      buckets.push({
        key: `${y}-${String(m + 1).padStart(2, "0")}-W${w}`,
        label: `Sem ${w} (${fmtDayMonth(start)}-${fmtDayMonth(end)})`,
      });
    }
    return buckets;
  }

  if (periodo === "trimestre") {
    const y = desde.getFullYear();
    const qStart = Math.floor(desde.getMonth() / 3) * 3;
    for (let m = qStart; m < qStart + 3; m++) {
      buckets.push({
        key: `${y}-${String(m + 1).padStart(2, "0")}`,
        label: fmtMonthYearShort(new Date(y, m, 1)),
      });
    }
    return buckets;
  }

  // personalizado
  const start = startOfDay(desde);
  const end = endOfDay(hasta);
  const spanDays = daysBetweenInclusive(start, end);
  if (spanDays <= 31) {
    for (let d = new Date(start); d <= end; d = shiftDays(d, 1)) {
      const raw = d.toISOString().slice(0, 10);
      buckets.push({ key: raw, label: fmtWeekdayDay(d) });
    }
    return buckets;
  }
  for (let d = new Date(start); d <= end; d = shiftDays(d, 7)) {
    const idx = Math.floor((startOfDay(d) - start) / 86400000 / 7) + 1;
    const wkStart = shiftDays(start, (idx - 1) * 7);
    const wkEndCandidate = shiftDays(wkStart, 6);
    const wkEnd = wkEndCandidate > end ? end : wkEndCandidate;
    const key = `P-W${idx}`;
    if (!seen.has(key)) {
      seen.add(key);
      buckets.push({
        key,
        label: `Sem ${idx} (${fmtDayMonth(wkStart)}-${fmtDayMonth(wkEnd)})`,
      });
    }
  }
  return buckets;
}

/**
 * Build chart series from already-filtered per-project data.
 * Using pre-filtered data guarantees the chart sums equal the stat card totals.
 *
 * chart.ingresos  per bucket === totalCobrado  across all buckets
 * chart.gastos    per bucket === totalGastado   across all buckets
 * chart.porCobrar per bucket === totalPorCobrar across all buckets
 */
function buildChartData(proyectosFiltrados, periodo, dateRange) {
  const axisBuckets = buildChartAxisBuckets(periodo, dateRange?.desde, dateRange?.hasta);
  const buckets = {};

  axisBuckets.forEach((b) => {
    buckets[b.key] = { periodo: b.label, ingresos: 0, gastos: 0, porCobrar: 0 };
  });

  proyectosFiltrados.forEach((p) => {
    p._gastosFiltrados.forEach((g) => {
      const { key, label } = getChartBucket(periodo, g.fecha, dateRange);
      if (!buckets[key]) buckets[key] = { periodo: label, ingresos: 0, gastos: 0, porCobrar: 0 };
      buckets[key].gastos += amountInMxn(g.monto, g.moneda);
    });

    p._cobrosFiltrados.forEach((c) => {
      const { key, label } = getChartBucket(periodo, c.fecha, dateRange);
      if (!buckets[key]) buckets[key] = { periodo: label, ingresos: 0, gastos: 0, porCobrar: 0 };
      const m = amountInMxn(c.monto, c.moneda);
      if (c.cobrado) buckets[key].ingresos += m;
      else buckets[key].porCobrar += m;
    });
  });

  return Object.values(buckets);
}

// ─── Annual report (always for the current calendar year) ────────────────────

function buildAnnualReport(projects) {
  const { desde: yearStart, hasta: yearEnd } = getDateRange("anio");

  const proyectosIniciados = projects.filter((p) => {
    if (!p.inicio) return false;
    // noon-parse to avoid timezone boundary issues on Jan 1 / Dec 31
    const d = new Date(`${p.inicio}T12:00:00`);
    return d >= yearStart && d <= yearEnd;
  }).length;

  const proyectosTerminados = projects.filter((p) => {
    if (p.status !== "terminado" || !p.fin) return false;
    const d = new Date(`${p.fin}T12:00:00`);
    return d >= yearStart && d <= yearEnd;
  }).length;

  const rows = projects
    .map((p) => {
      const gastosAnio = filtrarPorFecha(p.gastos, yearStart, yearEnd, "fecha");
      const cobrosAnio = filtrarPorFecha(p.cobros, yearStart, yearEnd, "fecha");
      const cobrosCobradosAnio = cobrosAnio.filter((c) => c.cobrado);
      const gastado = sumItemsInMxn(gastosAnio);
      const cobrado = sumItemsInMxn(cobrosCobradosAnio);
      const actividad = gastosAnio.length > 0 || cobrosAnio.length > 0;
      const gananciaEstimada = p.ingreso_esperado - gastado;

      return {
        id: p.id,
        proyecto: p.nombre,
        cliente: p.cliente,
        presupuesto: p.presupuesto,
        gastado,
        gastadoFmt: MXN(gastado),
        ingresoEsperado: p.ingreso_esperado,
        cobrado,
        cobradoFmt: MXN(cobrado),
        gananciaEstimada,
        gananciaFmt: MXN(gananciaEstimada),
        margen: PCT(gananciaEstimada, p.ingreso_esperado),
        actividad,
      };
    })
    .filter((r) => r.actividad);

  const totals = rows.reduce(
    (acc, r) => ({
      presupuesto: acc.presupuesto + r.presupuesto,
      gastado: acc.gastado + r.gastado,
      ingresoEsperado: acc.ingresoEsperado + r.ingresoEsperado,
      cobrado: acc.cobrado + r.cobrado,
      gananciaEstimada: acc.gananciaEstimada + r.gananciaEstimada,
    }),
    { presupuesto: 0, gastado: 0, ingresoEsperado: 0, cobrado: 0, gananciaEstimada: 0 },
  );

  const allGastosYear = projects.flatMap((p) => filtrarPorFecha(p.gastos, yearStart, yearEnd, "fecha"));
  const allCobrosYear = projects.flatMap((p) => filtrarPorFecha(p.cobros, yearStart, yearEnd, "fecha"));
  const allCobradoYear = allCobrosYear.filter((c) => c.cobrado);
  const totalsGastadoFmt = MXN(sumItemsInMxn(allGastosYear));
  const totalsCobradoFmt = MXN(sumItemsInMxn(allCobradoYear));
  const totalsGananciaFmt = MXN(totals.gananciaEstimada);

  const now = new Date();
  return {
    year: now.getFullYear(),
    subtitle: `1 ene - 31 dic ${now.getFullYear()}`,
    proyectosIniciados,
    proyectosTerminados,
    ingresoBrutoTotal: totals.cobrado,
    ingresoBrutoTotalFmt: totalsCobradoFmt,
    gananciaBrutaEstimada: totals.gananciaEstimada,
    gananciaBrutaEstimadaFmt: totalsGananciaFmt,
    rows,
    totals: {
      ...totals,
      gastadoFmt: totalsGastadoFmt,
      cobradoFmt: totalsCobradoFmt,
      gananciaFmt: totalsGananciaFmt,
      margen: PCT(totals.gananciaEstimada, totals.ingresoEsperado),
    },
  };
}

// ─── The hook ────────────────────────────────────────────────────────────────

/**
 * @param {Array}  projects  Active (non-archived) projects only.
 * @param {{ desde: Date|null, hasta: Date|null }} dateRange
 * @param {string} periodo   Period key used for chart bucketing granularity.
 *
 * @returns {{
 *   proyectosFiltrados: Array,
 *   totalCobrado: number,
 *   totalGastado: number,
 *   totalPorCobrar: number,
 *   gananciaBruta: number,
 *   totalPresup: number,
 *   totalIngEsp: number,
 *   proyectosActivos: Array,
 *   tareasPendientes: Array,
 *   facturasPorCobrar: Array,
 *   chartData: Array,
 *   chartNoDataInPeriod: boolean,
 *   annualReport: Object,
 *   overviewTotalCobrado: number,
 *   overviewTotalGastado: number,
 *   overviewPorCobrar: number,
 *   overviewFlujoNeto: number,
 *   overviewTotalPresupActivos: number,
 *   overviewTareasPendientes: Array,
 *   todasFacturasPendientes: Array,
 * }}
 */
export function useDashboardData(projects, dateRange, periodo) {
  const { desde, hasta } = dateRange;

  // ── Step 1: filter every project's sub-arrays once ────────────────────────
  // All derived values below come from this single computation.
  const proyectosFiltrados = useMemo(() =>
    projects.map((p) => {
      const gastosFiltrados   = filtrarPorFecha(p.gastos, desde, hasta, "fecha");
      const cobrosFiltrados   = filtrarPorFecha(p.cobros, desde, hasta, "fecha");
      const cobrosCobrados    = cobrosFiltrados.filter((c) => c.cobrado);
      const cobrosPendientes  = cobrosFiltrados.filter((c) => !c.cobrado);
      const tareasPendientesFiltradas = filtrarPorFecha(
        p.tareas.filter((t) => !t.hecha),
        desde, hasta, "fecha",
      );

      return {
        ...p,
        _gastosFiltrados:            gastosFiltrados,
        _cobrosFiltrados:            cobrosFiltrados,
        _cobrosCobrados:             cobrosCobrados,
        _cobrosPendientes:           cobrosPendientes,
        _tareasPendientesFiltradas:  tareasPendientesFiltradas,
        _gasto:     sumItemsInMxn(gastosFiltrados),
        _cobrado:   sumItemsInMxn(cobrosCobrados),
        _pendiente: sumItemsInMxn(cobrosPendientes),
      };
    }),
    [projects, desde, hasta], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // ── Step 2: aggregate scalars from proyectosFiltrados ────────────────────
  const totalCobrado   = useMemo(() => proyectosFiltrados.reduce((s, p) => s + p._cobrado,  0), [proyectosFiltrados]);
  const totalGastado   = useMemo(() => proyectosFiltrados.reduce((s, p) => s + p._gasto,    0), [proyectosFiltrados]);
  const totalPorCobrar = useMemo(() => proyectosFiltrados.reduce((s, p) => s + p._pendiente, 0), [proyectosFiltrados]);

  // Fixed: both operands are period-filtered → consistent with every other number.
  // Old (buggy): totalIngEsp − totalGastado  (mixed static + filtered = nonsense)
  const gananciaBruta = totalCobrado - totalGastado;

  const totalCobradoDisplay = useMemo(() => MXN(totalCobrado), [totalCobrado]);
  const totalGastadoDisplay = useMemo(() => MXN(totalGastado), [totalGastado]);
  const totalPorCobrarDisplay = useMemo(() => MXN(totalPorCobrar), [totalPorCobrar]);
  const gananciaBrutaDisplay = useMemo(() => MXN(gananciaBruta), [gananciaBruta]);

  // Static project-level aggregates (intentionally NOT period-filtered —
  // budget and expected income are properties of the project, not a date range).
  const totalPresup  = useMemo(() => projects.reduce((s, p) => s + p.presupuesto,      0), [projects]);
  const totalIngEsp  = useMemo(() => projects.reduce((s, p) => s + p.ingreso_esperado, 0), [projects]);
  const proyectosActivos = useMemo(() => projects.filter((p) => p.status === "activo"), [projects]);

  /** Resumen global del dashboard: solo proyectos con status activo, sin filtro de fechas. */
  const overviewTotalCobrado = useMemo(
    () =>
      proyectosActivos.reduce(
        (s, p) => s + sumItemsInMxn(p.cobros.filter((c) => c.cobrado)),
        0,
      ),
    [proyectosActivos],
  );

  const overviewTotalGastado = useMemo(
    () => proyectosActivos.reduce((s, p) => s + sumItemsInMxn(p.gastos), 0),
    [proyectosActivos],
  );

  const overviewTotalPresupActivos = useMemo(
    () => proyectosActivos.reduce((s, p) => s + p.presupuesto, 0),
    [proyectosActivos],
  );

  const overviewPorCobrar = overviewTotalPresupActivos - overviewTotalCobrado;
  const overviewFlujoNeto = overviewTotalCobrado - overviewTotalGastado;

  const overviewTareasPendientes = useMemo(
    () =>
      proyectosActivos.flatMap((p) =>
        p.tareas
          .filter((t) => !t.hecha)
          .map((t) => ({ ...t, proyecto: p.nombre, pid: p.id, cliente: p.cliente })),
      ),
    [proyectosActivos],
  );

  /** Todas las facturas pendientes (no archivadas), para tabla del overview. */
  const todasFacturasPendientes = useMemo(
    () =>
      projects.flatMap((p) =>
        p.cobros
          .filter((c) => !c.cobrado)
          .map((c) => ({ ...c, proyecto: p.nombre, cliente: p.cliente, pid: p.id })),
      ),
    [projects],
  );

  // ── Step 3: flat lists used by tables ─────────────────────────────────────
  const tareasPendientes = useMemo(() =>
    proyectosFiltrados.flatMap((p) =>
      p._tareasPendientesFiltradas.map((t) => ({ ...t, proyecto: p.nombre, pid: p.id })),
    ),
    [proyectosFiltrados],
  );

  const facturasPorCobrar = useMemo(() =>
    proyectosFiltrados.flatMap((p) =>
      p._cobrosPendientes.map((c) => ({ ...c, proyecto: p.nombre, cliente: p.cliente })),
    ),
    [proyectosFiltrados],
  );

  // ── Step 4: chart — built from proyectosFiltrados, not re-filtered ────────
  const chartData = useMemo(
    () => buildChartData(proyectosFiltrados, periodo, dateRange),
    [proyectosFiltrados, periodo, dateRange],
  );

  const chartNoDataInPeriod = useMemo(() => {
    if (periodo === "personalizado" && (!desde || !hasta)) return true;
    if (!chartData.length) return true;
    return !chartData.some(
      (d) =>
        (Number(d.ingresos) || 0) + (Number(d.gastos) || 0) + (Number(d.porCobrar) || 0) > 0,
    );
  }, [chartData, periodo, desde, hasta]);

  // ── Step 5: annual report (always current calendar year, independent of filter)
  const annualReport = useMemo(() => buildAnnualReport(projects), [projects]);

  return {
    proyectosFiltrados,
    totalCobrado,
    totalGastado,
    totalPorCobrar,
    gananciaBruta,
    totalCobradoDisplay,
    totalGastadoDisplay,
    totalPorCobrarDisplay,
    gananciaBrutaDisplay,
    totalPresup,
    totalIngEsp,
    proyectosActivos,
    tareasPendientes,
    facturasPorCobrar,
    chartData,
    chartNoDataInPeriod,
    annualReport,
    overviewTotalCobrado,
    overviewTotalGastado,
    overviewPorCobrar,
    overviewFlujoNeto,
    overviewTotalPresupActivos,
    overviewTareasPendientes,
    todasFacturasPendientes,
  };
}

// ─── Supabase: carga real de proyectos (reemplaza datos mock / seed) ───────

function num(v) {
  if (v == null) return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function isoDate(d) {
  if (d == null || d === "") return null;
  if (typeof d === "string") return d.slice(0, 10);
  return d;
}

/**
 * Lee proyectos y relaciones desde Supabase y las adapta al shape que usa la UI
 * (p. ej. gastos.desc desde columna descripcion).
 */
export async function fetchProjectsFromSupabase() {
  const { data: proyectos, error: e0 } = await supabase
    .from("proyectos")
    .select("*")
    .order("id", { ascending: true });

  if (e0) throw new Error(e0.message);
  if (!proyectos?.length) return [];

  const ids = proyectos.map((p) => p.id);

  const [gRes, cRes, tRes] = await Promise.all([
    supabase.from("gastos").select("*").in("proyecto_id", ids),
    supabase.from("cobros").select("*").in("proyecto_id", ids),
    supabase.from("tareas").select("*").in("proyecto_id", ids),
  ]);

  if (gRes.error) throw new Error(gRes.error.message);
  if (cRes.error) throw new Error(cRes.error.message);
  if (tRes.error) throw new Error(tRes.error.message);

  const gastosBy = new Map();
  for (const g of gRes.data ?? []) {
    const pid = g.proyecto_id;
    if (!gastosBy.has(pid)) gastosBy.set(pid, []);
    gastosBy.get(pid).push({
      id: Number(g.id),
      cat: g.cat,
      desc: g.descripcion,
      monto: num(g.monto),
      moneda: g.moneda === "USD" ? "USD" : "MXN",
      fecha: isoDate(g.fecha),
      factura: g.factura ?? "",
      comprobante: g.comprobante ?? null,
    });
  }

  const cobrosBy = new Map();
  for (const c of cRes.data ?? []) {
    const pid = c.proyecto_id;
    if (!cobrosBy.has(pid)) cobrosBy.set(pid, []);
    cobrosBy.get(pid).push({
      id: Number(c.id),
      concepto: c.concepto,
      monto: num(c.monto),
      moneda: c.moneda === "USD" ? "USD" : "MXN",
      fecha: isoDate(c.fecha),
      cobrado: !!c.cobrado,
    });
  }

  const tareasBy = new Map();
  for (const t of tRes.data ?? []) {
    const pid = t.proyecto_id;
    if (!tareasBy.has(pid)) tareasBy.set(pid, []);
    tareasBy.get(pid).push({
      id: Number(t.id),
      nombre: t.nombre,
      hecha: !!t.hecha,
      fecha: isoDate(t.fecha),
    });
  }

  return proyectos.map((p) => ({
    id: Number(p.id),
    nombre: p.nombre,
    cliente: p.cliente,
    inicio: isoDate(p.inicio),
    fin: isoDate(p.fin),
    status: p.status,
    avance: num(p.avance),
    presupuesto: num(p.presupuesto),
    ingreso_esperado: num(p.ingreso_esperado),
    notas: p.notas ?? "",
    archivado: !!p.archivado,
    fecha_archivado: p.fecha_archivado,
    gastos: gastosBy.get(p.id) ?? [],
    cobros: cobrosBy.get(p.id) ?? [],
    tareas: tareasBy.get(p.id) ?? [],
  }));
}

/** Estado global de proyectos cargados desde Supabase (misma forma que el seed). */
export function useSupabaseProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchProjectsFromSupabase();
      setProjects(rows);
    } catch (e) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { projects, setProjects, loading, error, refetch };
}
