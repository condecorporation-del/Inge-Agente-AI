/**
 * Verifica conexión a PostgreSQL usando variables de .env (no imprime contraseñas).
 * También prueba el cliente Supabase JS (anon) contra PostgREST.
 * Uso: npm run db:verify
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import pg from "pg";

function wantsSsl() {
  const u = process.env.DATABASE_URL || "";
  if (/sslmode=require|sslmode=verify-full|sslmode=verify-ca/i.test(u)) return true;
  const flag = (process.env.PGSSL || "").toLowerCase();
  return flag === "1" || flag === "true" || flag === "require";
}

function getConfig() {
  if (process.env.DATABASE_URL?.trim()) {
    return {
      connectionString: process.env.DATABASE_URL.trim(),
      ssl: wantsSsl() ? { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
    };
  }

  const user = process.env.PGUSER;
  const database = process.env.PGDATABASE;
  if (!user || !database) {
    console.error(
      "Falta configuración Postgres. Define DATABASE_URL o PGUSER+PGDATABASE (y PGHOST si no es localhost).",
    );
    console.error("Plantilla: copia .env.example → .env y rellena valores.");
    process.exit(1);
  }

  return {
    host: process.env.PGHOST || "localhost",
    port: Number(process.env.PGPORT || 5432),
    user,
    password: process.env.PGPASSWORD || "",
    database,
    ssl: wantsSsl() ? { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== "false" } : undefined,
  };
}

function redactConnectionSummary(cfg) {
  if (cfg.connectionString) {
    try {
      const u = new URL(cfg.connectionString);
      return `DATABASE_URL → ${u.protocol}//${u.username || "?"}@${u.hostname}:${u.port || "5432"}/${u.pathname?.slice(1) || ""}`;
    } catch {
      return "DATABASE_URL (configurada)";
    }
  }
  return `PG → ${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database}`;
}

const config = getConfig();
const pool = new pg.Pool({ ...config, max: 1, connectionTimeoutMillis: 10_000 });

try {
  const client = await pool.connect();
  try {
    const v = await client.query("SELECT version() AS v, current_database() AS db, current_user AS role");
    const row = v.rows[0];
    console.log("Postgres OK");
    console.log(" ", redactConnectionSummary(config));
    console.log("  base de datos:", row.db);
    console.log("  rol:", row.role);
    console.log(" ", row.v.split("\n")[0]);

    const tables = await client.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
    );
    if (tables.rows.length) {
      console.log("  tablas en public:", tables.rows.map((r) => r.table_name).join(", "));
    } else {
      console.log("  (sin tablas en public; ejecuta db/schema.sql cuando tengas permisos)");
    }
  } finally {
    client.release();
  }
  await pool.end();

  const sbUrl = process.env.VITE_SUPABASE_URL?.trim();
  const sbAnon = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (sbUrl && sbAnon) {
    const sb = createClient(sbUrl, sbAnon, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const r = await sb.from("proyectos").select("id", { count: "exact", head: true });
    if (r.error) {
      console.error("Supabase JS (anon) ERROR:", r.error.message);
      process.exit(1);
    }
    console.log("Supabase JS (anon) OK — PostgREST responde (tabla proyectos).");
  } else {
    console.log("Supabase JS: omitido (falta VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY).");
  }

  process.exit(0);
} catch (err) {
  console.error("Postgres ERROR:", err.message || err);
  if (err.code === "28P01") console.error("  → usuario o contraseña incorrectos.");
  if (err.code === "3D000") console.error("  → la base de datos no existe.");
  if (err.code === "ECONNREFUSED") console.error("  → no hay servidor en ese host/puerto o firewall.");
  if (String(err.message || "").includes("permission denied for schema public")) {
    console.error("  → el rol no tiene USAGE/CREATE en schema public (ver db/fix_permissions_public.sql).");
  }
  await pool.end().catch(() => {});
  process.exit(1);
}
