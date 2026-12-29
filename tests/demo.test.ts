import test from "node:test";
import assert from "node:assert/strict";
import { positions, parseTrade, newAsset, history } from "@/demo/core";

const asset = newAsset(
  { symbol: "ITEM", displayName: "Test", market: "TH", instrumentType: "EQUITY", currency: "THB" },
  15,
  0,
);
const buy = parseTrade(
  {
    id: 1,
    symbol: "ITEM",
    date: "2024-01-03",
    book: 1,
    qty: 10,
    price: 10,
    fee: 1,
    broker: "Dime",
    notes: "",
    side: "buy",
  },
  asset,
);
const sell = { ...buy, id: 2, side: "sell", price: 15, date: "2024-01-04" };

test("sales respect the individual book and date, including historical edits", () => {
  assert.throws(() => positions([buy, { ...sell, book: 2 }], [asset]), /Cannot sell/);
  assert.throws(() => positions([sell, { ...buy, date: "2024-02-10" }], [asset]), /Cannot sell/);
  const [result] = positions([sell, buy], [asset]);
  assert.equal(result.qty, 0);
  assert.equal(result.fees, 2);
  assert.equal(result.realized, 48);
});

test("test timeline changes when shares change and includes fees in returns", () => {
  const dates = ["2024-01-03", "2024-01-04"];
  const { timeline } = history([buy], [asset], asset, dates, () => [10, 15]);
  assert.equal(timeline.portfolio.at(-1)?.value, 150);
  assert.equal(timeline.performanceSeries.absolute.at(-1)?.portfolioReturnPercent, 48.51);
  assert.equal(
    history([buy, { ...sell, qty: 6 }], [asset], asset, dates, () => [
      10, 15,
    ]).timeline.portfolio.at(-1)?.value,
    60,
  );
});
