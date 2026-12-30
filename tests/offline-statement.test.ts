import test from "node:test";
import assert from "node:assert/strict";
import type { ParsedTransactionExcelRow } from "../src/lib/transactions/excel";
import { readStatement } from "../src/lib/transactions/offline-statement";

function trade(
  rowNumber: number,
  side: "BUY" | "SELL",
  quantity: number,
  currency = "USD",
): ParsedTransactionExcelRow {
  return {
    rowNumber,
    values: {
      instrumentAction: null,
      instrumentId: null,
      displayName: null,
      market: null,
      instrumentType: null,
      providerSymbol: null,
      broker: null,
      notes: null,
      symbol: "abc",
      currency,
      side,
      tradeDate: "2026-05-28",
      quantity,
      price: side === "BUY" ? 10 : 12,
      fee: 0,
    },
  };
}

test("preview uses export order for same-day trades and displays newest first", () => {
  const { transactions, positions } = readStatement([trade(3, "BUY", 3), trade(4, "SELL", 2)]);
  assert.equal(transactions[0].side, "SELL");
  assert.equal(positions?.[0].symbol, "ABC");
  assert.equal(positions?.[0].quantity, 1);
  assert.equal(positions?.[0].realizedPnl, 4);
});

test("preview preserves partial history without inventing holdings", () => {
  const result = readStatement([trade(3, "SELL", 1)]);
  assert.equal(result.positions, null);
  assert.equal(result.transactions.length, 1);
  assert.throws(() => readStatement([]));
  assert.throws(() => readStatement([trade(3, "BUY", 2), trade(4, "BUY", 2, "THB")]));
  assert.throws(() => readStatement([trade(3, "BUY", -1)]));
});
