import test from "node:test";
import assert from "node:assert/strict";
import {
  databaseOutageCode,
  databaseUnavailableResponse,
  monthlyAllowanceHint,
} from "../src/lib/db/availability";

test("recognises the driver's resource error through a Drizzle query failure", () => {
  const cause = Object.assign(new Error("quota"), { code: "53000" });
  assert.equal(databaseOutageCode(new Error("Failed query", { cause })), "53000");
  assert.equal(
    databaseOutageCode(Object.assign(new Error(), { code: "ECONNREFUSED" })),
    "ECONNREFUSED",
  );
});

test("schema errors, constraints and unexpected exceptions are not outages", () => {
  for (const code of ["42P01", "23505", "22001", "NEXT_REDIRECT", undefined]) {
    assert.equal(databaseOutageCode(Object.assign(new Error(), { code })), null);
  }
});

test("unavailable reads signal a retry without caching an empty portfolio", async () => {
  const response = databaseUnavailableResponse();
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.ok(Number(response.headers.get("Retry-After")) > 0);
  assert.equal((await response.json()).error.code, "DATABASE_UNAVAILABLE");
});

test("monthly reset guidance uses UTC and excludes unrelated resource errors", () => {
  const date = new Date("2026-12-31T23:59:59Z");
  const cause = Object.assign(new Error("Monthly data transfer limit exceeded"), { code: "53000" });
  assert.equal(
    monthlyAllowanceHint(new Error("Failed query", { cause }), date),
    "2027-01-01T00:00:00.000Z",
  );
  assert.equal(
    monthlyAllowanceHint(Object.assign(new Error("Disk full"), { code: "53000" }), date),
    null,
  );
  assert.equal(monthlyAllowanceHint(new Error("network transfer failed"), date), null);
});

test("Neon may report a generic resource limit without mentioning transfer", () => {
  const now = new Date("2026-12-30T18:00:00Z");
  const cause = Object.assign(new Error("Resource limit reached"), { code: "53000" });
  const error = new Error("query failed", { cause });
  const neon = "postgresql://example.neon.tech/db";
  assert.equal(monthlyAllowanceHint(error, now, neon), "2027-01-01T00:00:00.000Z");
  assert.equal(monthlyAllowanceHint(error, now, "postgresql://localhost/db"), null);
  assert.equal(
    monthlyAllowanceHint(Object.assign(new Error(), { code: "53300" }), now, neon),
    null,
  );
  assert.equal(
    monthlyAllowanceHint(Object.assign(new Error("Disk full"), { code: "53000" }), now, neon),
    null,
  );
});
