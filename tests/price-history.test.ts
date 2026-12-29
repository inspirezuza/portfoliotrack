import assert from "node:assert/strict";
import test from "node:test";
import { PriceBlockCache, loadDailyPrices, loadIntradayPrices } from "@/lib/db/price-history";

test("cached price points survive concurrent eviction and are parsed afresh", () => {
  const cache = new PriceBlockCache(100, 1);
  const first = { digest: "first", payload: '[["-01-01",0],["-01-02",132.1234567]]' };
  const points = cache.read(first, cache.snapshot());
  const snapshot = cache.snapshot();
  points[0][1] = 35;
  const next = { digest: "corrected", payload: '[["-01-01",1]]' };
  assert.deepEqual(cache.read(next, snapshot), [["-01-01", 1]]);
  assert.equal(cache.snapshot().has(first.digest), false);
  assert.deepEqual(cache.read({ digest: first.digest, payload: null }, snapshot), [
    ["-01-01", 0],
    ["-01-02", 132.1234567],
  ]);
});

test("oversized blocks are served once and missing payloads fail explicitly", () => {
  const cache = new PriceBlockCache(4);
  const payload = '[["-28T09:45:00.000Z",5]]';
  assert.deepEqual(cache.read({ digest: "x", payload }, cache.snapshot()), JSON.parse(payload));
  assert.equal(cache.snapshot().size, 0);
  assert.throws(
    () => cache.read({ digest: "x", payload: null }, cache.snapshot()),
    /Missing market price block/,
  );
});

test("empty price selections skip Postgres", async () => {
  assert.deepEqual(await loadDailyPrices([]), []);
  assert.deepEqual(await loadIntradayPrices([]), []);
});
