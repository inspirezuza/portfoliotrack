import test from "node:test";
import assert from "node:assert/strict";
import { databaseOutageCode, databaseUnavailableResponse } from "../src/lib/db/availability";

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
