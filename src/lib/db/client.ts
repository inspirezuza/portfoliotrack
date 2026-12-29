import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzleNodePostgres } from "drizzle-orm/node-postgres";
import { Pool as NodePostgresPool } from "pg";
import { databaseOutageCode } from "./availability";
import { logServerWarn } from "@/lib/observability/server-log";
import * as schema from "./schema";

const DEFAULT_LOCAL_DATABASE_URL = "postgresql://postgres@localhost:5432/portfoliotrack";

function getDatabaseUrl() {
  const localDatabaseUrl = process.env.LOCAL_DATABASE_URL;
  const hostedDatabaseUrl = process.env.DATABASE_URL;
  const databaseUrl =
    process.env.NODE_ENV === "production"
      ? hostedDatabaseUrl || localDatabaseUrl || ""
      : localDatabaseUrl || hostedDatabaseUrl || DEFAULT_LOCAL_DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL or LOCAL_DATABASE_URL is required to connect to Postgres.");
  }

  return databaseUrl;
}

function isLocalDatabaseUrl(databaseUrl: string) {
  try {
    const hostname = new URL(databaseUrl).hostname;

    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

export function createDatabaseHandle() {
  const databaseUrl = getDatabaseUrl();

  if (isLocalDatabaseUrl(databaseUrl)) {
    const pool = new NodePostgresPool({ connectionString: databaseUrl });
    const db = drizzleNodePostgres(pool, { schema });

    return { db, pool };
  }

  const pool = new NeonPool({ connectionString: databaseUrl });
  // Neon can emit a second error when closing the idle WebSocket after
  // rejecting a query. Without a listener that event terminates the worker.
  pool.on("error", (error: unknown) => {
    logServerWarn("database.idle_client_error", "Neon closed an idle connection.", {
      code: databaseOutageCode(error),
    });
  });
  const db = drizzleNeon(pool, { schema });

  return { db, pool };
}

export type DatabaseHandle = ReturnType<typeof createDatabaseHandle>;
