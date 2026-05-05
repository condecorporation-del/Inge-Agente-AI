/**
 * Genera seed.sql desde src/data/seed.js para ejecutarlo en Supabase (SQL Editor).
 *
 * No abre conexión Postgres: el puerto 5432 suele estar bloqueado en local;
 * el SQL resultante se pega o corre en el dashboard.
 *
 * INSERT ... ON CONFLICT (id) DO NOTHING — re-ejecutable.
 * IDs de gastos/cobros/tareas se remapean a (proyecto_id * 10000 + id_local)
 * porque en el seed los ids locales se repiten por proyecto.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SEED } from "../src/data/seed.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, "..", "seed.sql");

function sqlStr(s) {
  if (s == null || s === "") return "NULL";
  return `'${String(s).replace(/'/g, "''")}'`;
}

function sqlDate(d) {
  if (d == null || d === "") return "NULL";
  return sqlStr(String(d).slice(0, 10));
}

function sqlTsTz(v) {
  if (v == null) return "NULL";
  return sqlStr(String(v));
}

function sqlBool(b) {
  return b ? "true" : "false";
}

function sqlNumeric(n) {
  const x = Number(n);
  if (!Number.isFinite(x)) return "0";
  return x.toFixed(2);
}

function childGlobalId(proyectoId, localId) {
  return proyectoId * 10_000 + localId;
}

const lines = [];
lines.push("-- Generado por scripts/seed-db.mjs (no ejecuta conexión a DB).");
lines.push("-- Orden: proyectos → gastos → cobros → tareas.");
lines.push("");

for (const p of SEED) {
  lines.push(
    `INSERT INTO proyectos (id, nombre, cliente, inicio, fin, status, avance, presupuesto, ingreso_esperado, notas, archivado, fecha_archivado) VALUES (${p.id}, ${sqlStr(p.nombre)}, ${sqlStr(p.cliente)}, ${sqlDate(p.inicio)}, ${sqlDate(p.fin)}, ${sqlStr(p.status)}, ${Number(p.avance)}, ${sqlNumeric(p.presupuesto)}, ${sqlNumeric(p.ingreso_esperado)}, ${p.notas != null ? sqlStr(p.notas) : "NULL"}, ${sqlBool(!!p.archivado)}, ${sqlTsTz(p.fecha_archivado)}) ON CONFLICT (id) DO NOTHING;`,
  );
}

lines.push("");

for (const p of SEED) {
  for (const g of p.gastos) {
    const gid = childGlobalId(p.id, g.id);
    const comp = g.comprobante != null ? sqlStr(g.comprobante) : "NULL";
    lines.push(
      `INSERT INTO gastos (id, proyecto_id, cat, descripcion, monto, moneda, fecha, factura, comprobante) VALUES (${gid}, ${p.id}, ${sqlStr(g.cat)}, ${sqlStr(g.desc)}, ${sqlNumeric(g.monto)}, ${sqlStr(g.moneda ?? "MXN")}, ${sqlDate(g.fecha)}, ${sqlStr(g.factura ?? "")}, ${comp}) ON CONFLICT (id) DO NOTHING;`,
    );
  }
}

lines.push("");

for (const p of SEED) {
  for (const c of p.cobros) {
    const cid = childGlobalId(p.id, c.id);
    lines.push(
      `INSERT INTO cobros (id, proyecto_id, concepto, monto, moneda, fecha, cobrado) VALUES (${cid}, ${p.id}, ${sqlStr(c.concepto)}, ${sqlNumeric(c.monto)}, ${sqlStr(c.moneda ?? "MXN")}, ${sqlDate(c.fecha)}, ${sqlBool(!!c.cobrado)}) ON CONFLICT (id) DO NOTHING;`,
    );
  }
}

lines.push("");

for (const p of SEED) {
  for (const t of p.tareas) {
    const tid = childGlobalId(p.id, t.id);
    lines.push(
      `INSERT INTO tareas (id, proyecto_id, nombre, hecha, fecha) VALUES (${tid}, ${p.id}, ${sqlStr(t.nombre)}, ${sqlBool(!!t.hecha)}, ${sqlDate(t.fecha)}) ON CONFLICT (id) DO NOTHING;`,
    );
  }
}

lines.push("");
lines.push("-- Ajustar secuencias tras inserts con id explícito");
lines.push(
  "SELECT setval(pg_get_serial_sequence('proyectos', 'id'), COALESCE((SELECT MAX(id) FROM proyectos), 1), true);",
);
lines.push(
  "SELECT setval(pg_get_serial_sequence('gastos', 'id'), COALESCE((SELECT MAX(id) FROM gastos), 1), true);",
);
lines.push(
  "SELECT setval(pg_get_serial_sequence('cobros', 'id'), COALESCE((SELECT MAX(id) FROM cobros), 1), true);",
);
lines.push(
  "SELECT setval(pg_get_serial_sequence('tareas', 'id'), COALESCE((SELECT MAX(id) FROM tareas), 1), true);",
);

const sql = lines.join("\n");
writeFileSync(outPath, sql, "utf8");

console.log("Escrito:", outPath);
console.log("");
console.log("--- seed.sql ---");
console.log(sql);
