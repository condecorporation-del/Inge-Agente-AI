import { supabase } from "./supabase.js";

const PROYECTO_COLS = new Set([
  "nombre",
  "cliente",
  "inicio",
  "fin",
  "status",
  "avance",
  "presupuesto",
  "ingreso_esperado",
  "notas",
  "archivado",
  "fecha_archivado",
]);

function emptyToNull(v) {
  if (v == null || v === "") return null;
  return String(v).slice(0, 10);
}

function isoDate(d) {
  if (d == null || d === "") return null;
  if (typeof d === "string") return d.slice(0, 10);
  return d;
}

function serializeComprobante(v) {
  if (v == null) return null;
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function parseComprobante(s) {
  if (s == null || s === "") return null;
  if (typeof s === "object") return s;
  try {
    return JSON.parse(s);
  } catch {
    return s;
  }
}

function normCur(m) {
  return m === "USD" ? "USD" : "MXN";
}

function mapGastoRow(r) {
  return {
    id: Number(r.id),
    cat: r.cat,
    desc: r.descripcion,
    monto: Number(r.monto),
    moneda: normCur(r.moneda),
    fecha: isoDate(r.fecha),
    factura: r.factura ?? "",
    comprobante: parseComprobante(r.comprobante),
  };
}

function mapCobroRow(r) {
  return {
    id: Number(r.id),
    concepto: r.concepto,
    monto: Number(r.monto),
    moneda: normCur(r.moneda),
    fecha: isoDate(r.fecha),
    cobrado: !!r.cobrado,
  };
}

function mapTareaRow(r) {
  return {
    id: Number(r.id),
    nombre: r.nombre,
    hecha: !!r.hecha,
    fecha: isoDate(r.fecha),
  };
}

function mapProjectRow(data) {
  return {
    id: Number(data.id),
    nombre: data.nombre,
    cliente: data.cliente,
    inicio: isoDate(data.inicio),
    fin: isoDate(data.fin),
    status: data.status,
    avance: Number(data.avance),
    presupuesto: Number(data.presupuesto),
    ingreso_esperado: Number(data.ingreso_esperado),
    notas: data.notas ?? "",
    archivado: !!data.archivado,
    fecha_archivado: data.fecha_archivado,
    gastos: [],
    cobros: [],
    tareas: [],
  };
}

/** Campos de `proyectos` presentes en `ch` listos para update/insert. */
function projectPayloadFromPatch(ch) {
  const row = {};
  for (const k of PROYECTO_COLS) {
    if (!(k in ch)) continue;
    if (k === "inicio" || k === "fin") row[k] = emptyToNull(ch[k]);
    else if (k === "notas") row[k] = ch[k] != null && String(ch[k]).trim() !== "" ? String(ch[k]).trim() : null;
    else row[k] = ch[k];
  }
  return row;
}

function gastoChanged(a, b) {
  return (
    a.cat !== b.cat ||
    a.desc !== b.desc ||
    Number(a.monto) !== Number(b.monto) ||
    normCur(a.moneda) !== normCur(b.moneda) ||
    a.fecha !== b.fecha ||
    (a.factura ?? "") !== (b.factura ?? "") ||
    JSON.stringify(a.comprobante ?? null) !== JSON.stringify(b.comprobante ?? null)
  );
}

function cobroChanged(a, b) {
  return (
    a.concepto !== b.concepto ||
    Number(a.monto) !== Number(b.monto) ||
    normCur(a.moneda) !== normCur(b.moneda) ||
    a.fecha !== b.fecha ||
    !!a.cobrado !== !!b.cobrado
  );
}

function tareaChanged(a, b) {
  return a.nombre !== b.nombre || !!a.hecha !== !!b.hecha || a.fecha !== b.fecha;
}

async function syncGastos(prevProject, newList) {
  const prevList = prevProject.gastos;
  const prevIds = new Set(prevList.map((g) => g.id));
  const newIds = new Set(newList.map((g) => g.id));

  for (const og of prevList) {
    if (!newIds.has(og.id)) {
      const { error } = await supabase.from("gastos").delete().eq("id", og.id);
      if (error) throw new Error(error.message);
    }
  }

  const out = [];
  for (const g of newList) {
    if (!prevIds.has(g.id)) {
      const { data, error } = await supabase
        .from("gastos")
        .insert({
          proyecto_id: prevProject.id,
          cat: g.cat,
          descripcion: g.desc,
          monto: g.monto,
          moneda: normCur(g.moneda),
          fecha: g.fecha,
          factura: g.factura ?? "",
          comprobante: serializeComprobante(g.comprobante),
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      out.push(mapGastoRow(data));
    } else {
      const og = prevList.find((x) => x.id === g.id);
      if (og && gastoChanged(og, g)) {
        const { error } = await supabase
          .from("gastos")
          .update({
            cat: g.cat,
            descripcion: g.desc,
            monto: g.monto,
            moneda: normCur(g.moneda),
            fecha: g.fecha,
            factura: g.factura ?? "",
            comprobante: serializeComprobante(g.comprobante),
          })
          .eq("id", g.id);
        if (error) throw new Error(error.message);
      }
      out.push({ ...g, monto: Number(g.monto) });
    }
  }
  return out;
}

async function syncCobros(prevProject, newList) {
  const prevList = prevProject.cobros;
  const prevIds = new Set(prevList.map((c) => c.id));
  const newIds = new Set(newList.map((c) => c.id));

  for (const oc of prevList) {
    if (!newIds.has(oc.id)) {
      const { error } = await supabase.from("cobros").delete().eq("id", oc.id);
      if (error) throw new Error(error.message);
    }
  }

  const out = [];
  for (const c of newList) {
    if (!prevIds.has(c.id)) {
      const { data, error } = await supabase
        .from("cobros")
        .insert({
          proyecto_id: prevProject.id,
          concepto: c.concepto,
          monto: c.monto,
          moneda: normCur(c.moneda),
          fecha: c.fecha,
          cobrado: !!c.cobrado,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      out.push(mapCobroRow(data));
    } else {
      const oc = prevList.find((x) => x.id === c.id);
      if (oc && cobroChanged(oc, c)) {
        const { error } = await supabase
          .from("cobros")
          .update({
            concepto: c.concepto,
            monto: c.monto,
            moneda: normCur(c.moneda),
            fecha: c.fecha,
            cobrado: !!c.cobrado,
          })
          .eq("id", c.id);
        if (error) throw new Error(error.message);
      }
      out.push({ ...c, monto: Number(c.monto), cobrado: !!c.cobrado });
    }
  }
  return out;
}

async function syncTareas(prevProject, newList) {
  const prevList = prevProject.tareas;
  const prevIds = new Set(prevList.map((t) => t.id));
  const newIds = new Set(newList.map((t) => t.id));

  for (const ot of prevList) {
    if (!newIds.has(ot.id)) {
      const { error } = await supabase.from("tareas").delete().eq("id", ot.id);
      if (error) throw new Error(error.message);
    }
  }

  const out = [];
  for (const t of newList) {
    if (!prevIds.has(t.id)) {
      const { data, error } = await supabase
        .from("tareas")
        .insert({
          proyecto_id: prevProject.id,
          nombre: t.nombre,
          hecha: !!t.hecha,
          fecha: t.fecha ? t.fecha : null,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      out.push(mapTareaRow(data));
    } else {
      const ot = prevList.find((x) => x.id === t.id);
      if (ot && tareaChanged(ot, t)) {
        const { error } = await supabase
          .from("tareas")
          .update({
            nombre: t.nombre,
            hecha: !!t.hecha,
            fecha: t.fecha ? t.fecha : null,
          })
          .eq("id", t.id);
        if (error) throw new Error(error.message);
      }
      out.push({ ...t, hecha: !!t.hecha });
    }
  }
  return out;
}

/**
 * Persiste cambios parciales de un proyecto (campos de `proyectos` y/o listas).
 * Devuelve el objeto proyecto fusionado para el estado local.
 */
export async function persistProjectPatch(prev, ch) {
  let next = { ...prev, ...ch };

  if (ch.gastos !== undefined) {
    next = { ...next, gastos: await syncGastos(prev, ch.gastos) };
  }
  if (ch.cobros !== undefined) {
    next = { ...next, cobros: await syncCobros(prev, ch.cobros) };
  }
  if (ch.tareas !== undefined) {
    next = { ...next, tareas: await syncTareas(prev, ch.tareas) };
  }

  const payload = projectPayloadFromPatch(ch);
  if (Object.keys(payload).length > 0) {
    const { error } = await supabase.from("proyectos").update(payload).eq("id", prev.id);
    if (error) throw new Error(error.message);
  }

  return next;
}

export async function insertProjectFromDraft(p) {
  const row = {
    nombre: p.nombre,
    cliente: p.cliente,
    inicio: emptyToNull(p.inicio),
    fin: emptyToNull(p.fin),
    status: p.status ?? "activo",
    avance: p.avance ?? 0,
    presupuesto: p.presupuesto,
    ingreso_esperado: p.ingreso_esperado ?? 0,
    notas: p.notas?.trim() ? p.notas.trim() : null,
    archivado: false,
    fecha_archivado: null,
  };
  const { data, error } = await supabase.from("proyectos").insert(row).select().single();
  if (error) throw new Error(error.message);
  return mapProjectRow(data);
}

export async function archiveProjectById(id) {
  const ts = new Date().toISOString();
  const { error } = await supabase
    .from("proyectos")
    .update({ archivado: true, fecha_archivado: ts })
    .eq("id", id);
  if (error) throw new Error(error.message);
  return ts;
}

export async function deleteArchivedProjectById(id) {
  const { error } = await supabase.from("proyectos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
