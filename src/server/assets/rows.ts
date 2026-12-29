import "server-only";

import { loadDailyPrices, loadIntradayPrices } from "@/lib/db/price-history";
import type { DailyPrice, IntradayBar } from "@/lib/db/price-columns";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/runtime";
import {
  instruments,
  priceSnapshots,
  transactions,
  type Instrument,
  type PriceSnapshot,
} from "@/lib/db/schema";

export function quoteMatchesInstrumentCurrency(
  snapshot: PriceSnapshot | null,
  instrument: Instrument,
): snapshot is PriceSnapshot {
  return snapshot != null && snapshot.currency === instrument.currency;
}

export function filterMatchingHistoryRows(
  rows: Array<DailyPrice & { source: string }>,
  instrument: Instrument,
) {
  return rows
    .filter((row) => row.currency === instrument.currency)
    .sort((left, right) => left.priceDate.localeCompare(right.priceDate));
}

export function filterMatchingIntradayRows(rows: IntradayBar[], instrument: Instrument) {
  return rows
    .filter((row) => row.currency === instrument.currency)
    .sort((left, right) => left.observedAt.localeCompare(right.observedAt));
}

export async function getAssetRows(symbol: string, portfolioIds: number[]) {
  const [instrument] = await db.select().from(instruments).where(eq(instruments.symbol, symbol));

  if (instrument == null) {
    return null;
  }

  const [transactionRows, snapshot, historyRows, intradayRows] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(
        and(
          portfolioIds.length === 1
            ? eq(transactions.portfolioId, portfolioIds[0])
            : inArray(transactions.portfolioId, portfolioIds),
          eq(transactions.instrumentId, instrument.id),
        ),
      )
      .orderBy(asc(transactions.tradeDate), asc(transactions.createdAt), asc(transactions.id)),
    db
      .select()
      .from(priceSnapshots)
      .where(eq(priceSnapshots.instrumentId, instrument.id))
      .then((rows) => rows[0] ?? null),
    loadDailyPrices([instrument.id]),
    loadIntradayPrices([instrument.id]),
  ]);

  return {
    instrument,
    transactionRows,
    snapshot,
    historyRows,
    intradayRows,
  };
}

export async function getAssetMarketRows(instrumentId: number) {
  const [snapshot, historyRows, intradayRows] = await Promise.all([
    db
      .select()
      .from(priceSnapshots)
      .where(eq(priceSnapshots.instrumentId, instrumentId))
      .then((rows) => rows[0] ?? null),
    loadDailyPrices([instrumentId]),
    loadIntradayPrices([instrumentId]),
  ]);

  return {
    historyRows,
    intradayRows,
    snapshot,
  };
}
