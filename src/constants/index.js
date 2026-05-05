export const CURRENCY_MXN = "MXN";
export const CURRENCY_USD = "USD";

/** Colores de series en gráficas (dashboard). */
export const CHART_INCOME = "#00C49F";
export const CHART_EXPENSE = "#FF6B6B";
export const CHART_PENDING = "#FFB347";

/** Tipo de cambio fijo para totales agregados en dashboard (USD → MXN). */
export const FX_USD_TO_MXN = 20;

export const CURRENCY_SELECT = [
  { value: CURRENCY_MXN, label: "MXN $" },
  { value: CURRENCY_USD, label: "USD $" },
];

export function normalizeCurrency(m) {
  return m === CURRENCY_USD ? CURRENCY_USD : CURRENCY_MXN;
}

/** Formatea cantidad con la divisa indicada (MXN / USD). */
export function formatMoney(n, currency = CURRENCY_MXN) {
  const cur = normalizeCurrency(currency);
  return (Number(n) || 0).toLocaleString(cur === CURRENCY_USD ? "en-US" : "es-MX", {
    style: "currency",
    currency: cur,
    maximumFractionDigits: 0,
  });
}

export const MXN = (n) => formatMoney(n, CURRENCY_MXN);

/** Convierte un monto a equivalente MXN (USD × FX fijo; MXN sin cambio). */
export function amountInMxn(monto, moneda) {
  const n = Number(monto);
  if (!Number.isFinite(n)) return 0;
  const c = normalizeCurrency(moneda);
  return c === CURRENCY_USD ? n * FX_USD_TO_MXN : n;
}

/** Suma ítems con `monto` y `moneda` en equivalente MXN. */
export function sumItemsInMxn(items, getMonto = (x) => x.monto, getCurrency = (x) => x.moneda) {
  let s = 0;
  for (const it of items) {
    s += amountInMxn(getMonto(it), getCurrency(it));
  }
  return s;
}

/** Suma montos por divisa (objeto { MXN?: number, USD?: number }). */
export function sumByCurrency(items, getMonto = (x) => x.monto, getCurrency = (x) => x.moneda) {
  const out = {};
  for (const it of items) {
    const c = normalizeCurrency(getCurrency(it));
    const v = Number(getMonto(it));
    if (!Number.isFinite(v)) continue;
    out[c] = (out[c] || 0) + v;
  }
  return out;
}

/** Une totales por divisa (suma o resta si subtract). */
export function mergeCurrencyMaps(a, b, subtract = false) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  const out = {};
  for (const k of keys) {
    const va = a?.[k] || 0;
    const vb = b?.[k] || 0;
    out[k] = subtract ? va - vb : va + vb;
  }
  return out;
}

/**
 * Formatea totales multi-divisa → "MXN $1,000 · USD $500"
 * @param {Record<string, number>} sums
 */
export function formatCurrencyTotals(sums, options = {}) {
  const { omitZero = true, omitNearZero = true } = options;
  const order = [CURRENCY_MXN, CURRENCY_USD];
  const parts = [];
  const near = (x) => {
    const n = Number(x);
    if (!omitNearZero || !Number.isFinite(n) || n === 0) return false;
    return Math.abs(n) < 0.005;
  };

  for (const c of order) {
    const v = sums?.[c];
    if (v == null || (omitZero && !v) || near(v)) continue;
    parts.push(formatMoney(v, c));
  }
  for (const c of Object.keys(sums || {}).sort()) {
    if (order.includes(c)) continue;
    const v = sums[c];
    if (v == null || (omitZero && !v) || near(v)) continue;
    parts.push(formatMoney(v, c));
  }
  return parts.length ? parts.join(" · ") : formatMoney(0, CURRENCY_MXN);
}

/** Formatea mientras se escribe: comas en enteros y hasta 2 decimales. */
export function normalizeAmountTyping(value) {
  const s = String(value ?? "")
    .replace(/,/g, "")
    .replace(/[^\d.]/g, "");
  const parts = s.split(".");
  const intRaw = parts[0] ?? "";
  const decCombined = parts.length > 1 ? parts.slice(1).join("") : "";
  const decPart = decCombined.slice(0, 2);
  const intPart = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  if (parts.length === 1) return intPart;
  if (decPart.length > 0) return `${intPart}.${decPart}`;
  return `${intPart}.`;
}

export function parseAmountInput(displayValue) {
  const s = String(displayValue ?? "")
    .replace(/,/g, "")
    .trim();
  if (s === "" || s === ".") return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export const PCT = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

export const fDate = (d) =>
  d
    ? new Date(`${d}T12:00:00`).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      })
    : "—";

export const fMonth = (d) =>
  d
    ? new Date(`${d}T12:00:00`).toLocaleDateString("es-MX", {
        month: "short",
        year: "2-digit",
      })
    : "";

export const today = () => new Date().toISOString().split("T")[0];

let _id = 300;
export const uid = () => ++_id;

export const A = "#C05621";
export const AL = "#FEF3E8";
export const AB = "#9A3F16";

export const CATS = {
  mano_obra: "Mano de obra",
  materiales: "Materiales",
  otros: "Otros",
};

export const CAT_C = {
  mano_obra: "#1D4ED8",
  materiales: "#15803D",
  otros: "#7C3AED",
};

export const ST = {
  activo: { l: "Activo", c: "#16A34A", bg: "#F0FDF4" },
  pausado: { l: "Pausado", c: "#D97706", bg: "#FFFBEB" },
  terminado: { l: "Terminado", c: "#6B7280", bg: "#F9FAFB" },
};
