import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vercel from "../vercel.json";

test("market refresh uses just four weekday UTC slots with Bangkok time labels", () => {
  assert.deepEqual(
    vercel.crons,
    [5, 10, 15, 22].map((hour) => ({
      path: "/api/cron/market-data/" + String((hour + 7) % 24).padStart(2, "0") + "00",
      schedule: `0 ${hour} * * 1-5`,
    })),
  );
  for (const workflow of ["keep-warm", "market-refresh"]) {
    const config = readFileSync(`.github/workflows/${workflow}.yml`, "utf8");
    assert.doesNotMatch(config, /^\s*schedule:/m);
    assert.match(config, /^\s*workflow_dispatch:/m);
  }
});
