/**
 * Aplica db/schema.sql contra la base Postgres del proyecto Supabase.
 *
 * Nota: @supabase/supabase-js (PostgREST) no expone ejecución de SQL arbitrario
 * (DDL). El DDL se ejecuta con la conexión directa DATABASE_URL (misma instancia
 * que usa Supabase). Después se verifica el acceso por API con el cliente
 * admin (service role), que es la clave con privilegios elevados en PostgREST.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));

function wantsSsl() {
  const u = process.env.DATABASE_URL || "";
  if (/sslmode=require|sslmode=verify-full|sslmode=verify-ca/i.test(u)) return true;
  const flag = (process.env.PGSSL || "").toLowerCase();
  return flag === "1" || flag === "true" || flag === "require";
}

function pgConfig() {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    console.error("Falta DATABASE_URL en .env (conexión directa Postgres de Supabase).");
    process.exit(1);
  }
  return {
    connectionString,
    ssl: wantsSsl() ? { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
  };
}

const schemaPath = join(__dirname, "..", "db", "schema.sql");
const sql = readFileSync(schemaPath, "utf8");

const pool = new pg.Pool({ ...pgConfig(), max: 1, connectionTimeoutMillis: 30_000 });

try {
  const client = await pool.connect();
  try {
    console.log("Aplicando DDL desde", schemaPath);
    await client.query(sql);
    console.log("DDL aplicado (Postgres directo).");
  } finally {
    client.release();
  }
} catch (err) {
  console.error("Error aplicando schema (Postgres):", err.message || err);
  await pool.end().catch(() => {});
  process.exit(1);
}

await pool.end();

const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !serviceKey) {
  console.warn("Omitiendo verificación PostgREST: define VITE_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(0);
}

const admin = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { data, error } = await admin.from("proyectos").select("id").limit(1);

if (error) {
  console.error("Verificación Supabase JS (service role) falló:", error.message);
  process.exit(1);
}

console.log("Supabase JS (service role) OK — consulta a `proyectos`:", data?.length ?? 0, "fila(s).");
process.exit(0);
