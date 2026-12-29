import { logServerWarn } from "@/lib/observability/server-log";

// Drizzle wraps the driver's SQLSTATE in cause. A bad query or a missing table
// should still fail loudly instead of looking like a temporary service outage.
export function databaseOutageCode(error: unknown): string | null {
  const seen = new Set<unknown>();
  while (error instanceof Error && !seen.has(error)) {
    seen.add(error);
    const code = "code" in error ? error.code : null;
    if (
      typeof code === "string" &&
      /^(53000|53300|57P0[123]|0800[136]|ECONNREFUSED|ECONNRESET|ETIMEDOUT|EAI_AGAIN)$/.test(code)
    ) {
      return code;
    }
    error = error.cause;
  }
  return null;
}

export function reportDatabaseOutage(error: unknown) {
  const code = databaseOutageCode(error);
  if (!code) return false;

  logServerWarn("database.unavailable", "Portfolio database is unavailable.", { code });
  return true;
}

export function databaseUnavailableResponse() {
  return Response.json(
    {
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Portfolio data is temporarily unavailable.",
      },
    },
    { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "300" } },
  );
}
