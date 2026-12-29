import { calculatePositions } from "@/lib/portfolio/positions";
import { buildPortfolioBenchmarkTimeline } from "@/lib/portfolio/timeline";
import { transactionInputSchema, type TransactionInput } from "@/lib/validation/transaction";
import { getKnownDrMetadata } from "@/lib/instruments/dr-metadata";
import { instrumentInputSchema } from "@/lib/validation/instrument";
import {
  buildPortfolioMonthlyReturns,
  calculateBenchmarkReturnPercent,
} from "@/server/dashboard/benchmark-monthly-returns";
export { calculateCostBasisPerformance } from "@/server/holdings/cost-basis-performance";
export { calculatePeriodPerformance } from "@/server/holdings/period-performance";
export {
  getNextTransactionSort,
  getVisibleTransactions,
} from "@/components/transaction-table/table-helpers";
export { buildOpenHoldingLots } from "@/server/holdings/lots";

type Asset = {
  symbol: string;
  i: number;
  name: string;
  price: number;
  day: number;
  market: string;
  instrumentType?: string;
  providerSymbol?: string;
};
type Trade = {
  id: number;
  book: number;
  date: string;
  symbol: string;
  price: number;
  qty: number;
  fee: number;
  broker: string;
  notes: string;
  side: string;
};

export function instrument(asset: Asset) {
  const market = asset.market === "US" ? "US" : "TH";
  return {
    id: asset.i + 1,
    symbol: asset.symbol,
    displayName: asset.name,
    market,
    providerSymbol: asset.providerSymbol ?? (market === "US" ? asset.symbol : asset.symbol + ".BK"),
    instrumentType:
      asset.instrumentType ??
      (asset.market === "DR"
        ? "DR"
        : ["SPYM", "QQQ", "TDEX"].includes(asset.symbol)
          ? "ETF"
          : "EQUITY"),
    currency: market === "US" ? "USD" : "THB",
  };
}

export function newAsset(raw: unknown, price: number, i: number) {
  const input = instrumentInputSchema.parse(raw);
  if (!["THB", "USD"].includes(input.currency))
    throw new Error("Demo FX supports THB and USD only.");
  return {
    ...input,
    name: input.displayName,
    i,
    price,
    day: 0,
    market: input.instrumentType === "DR" ? "DR" : input.currency === "USD" ? "US" : "TH",
  };
}

export function underlying(asset: Asset) {
  return getKnownDrMetadata(instrument(asset));
}

export function asTransaction(row: Trade, asset: Asset) {
  return {
    grossAmount: row.qty * row.price,
    netAmount: row.qty * row.price + (row.side === "sell" ? -1 : 1) * row.fee,
    id: row.id,
    portfolioId: row.book,
    instrumentId: asset.i + 1,
    tradeDate: row.date,
    side: row.side.toUpperCase() as TransactionInput["side"],
    quantity: row.qty,
    price: row.price,
    fee: row.fee,
    notes: row.notes || null,
    broker: row.broker.toUpperCase(),
    createdAt: "",
    updatedAt: "",
    instrument: instrument(asset),
  };
}

export function toTrade(input: TransactionInput, asset: Asset, book: number, id: number): Trade {
  return {
    id,
    book,
    symbol: asset.symbol,
    date: input.tradeDate,
    side: input.side.toLowerCase(),
    broker: input.broker === "WEBULL" ? "Webull" : "Dime",
    qty: input.quantity,
    price: input.price,
    fee: input.fee,
    notes: input.notes ?? "",
  };
}

export function parseTrade(row: Trade, asset: Asset) {
  const result = transactionInputSchema.safeParse({
    instrumentId: asset.i + 1,
    tradeDate: row.date,
    side: row.side,
    broker: row.broker,
    quantity: row.qty,
    price: row.price,
    fee: row.fee,
    notes: row.notes,
  });
  if (!result.success) throw new Error(result.error.issues[0].message);
  return toTrade(result.data, asset, Number(row.book), row.id);
}

export const fx = (asset: Asset) => (asset.market === "US" ? 34.2 : 1);

// Each book is validated independently, including later sales affected by
// changes to older trades. Closed positions still contribute fees and P&L.
export function positions(rows: Trade[], assets: Asset[], book = 0) {
  const lookup = new Map(assets.map((a) => [a.symbol, a]));
  const groups = new Map<number, ReturnType<typeof asTransaction>[]>();
  for (const row of rows) {
    if (book && row.book !== book) continue;
    const list = groups.get(row.book) ?? [];
    list.push(asTransaction(row, lookup.get(row.symbol)!));
    groups.set(row.book, list);
  }
  const totals = new Map<number, { qty: number; cost: number; realized: number; fees: number }>();
  for (const group of groups.values()) {
    for (const [id, position] of calculatePositions(group)) {
      const total = totals.get(id) ?? { qty: 0, cost: 0, realized: 0, fees: 0 };
      total.qty += position.quantity;
      total.cost += position.totalCost;
      total.realized += position.realizedPnl;
      total.fees += position.totalFees;
      totals.set(id, total);
    }
  }
  return assets
    .flatMap((asset) => {
      const total = totals.get(asset.i + 1);
      if (!total) return [];
      const rate = fx(asset);
      const value = total.qty * asset.price * rate;
      const basis = total.cost * rate;
      return [
        {
          ...asset,
          qty: total.qty,
          value,
          basis,
          gain: value - basis,
          realized: total.realized * rate,
          fees: total.fees * rate,
          change: (value * asset.day) / (100 + asset.day),
        },
      ];
    })
    .sort((a, b) => b.value - a.value);
}

export function history(
  rows: Trade[],
  assets: Asset[],
  benchmark: Asset,
  dates: string[],
  quotes: (asset: Asset) => number[],
) {
  const lookup = new Map(assets.map((a) => [a.symbol, a]));
  const used = new Set(rows.map((row) => row.symbol));
  used.add(benchmark.symbol);
  const selected = assets.filter((a) => used.has(a.symbol));
  const benchmarkPrices = quotes(benchmark);
  const timeline = buildPortfolioBenchmarkTimeline({
    instruments: selected.map((a) => ({
      instrumentId: a.i + 1,
      symbol: a.symbol,
      currency: "THB",
    })),
    transactions: rows.map((row) => {
      const asset = lookup.get(row.symbol)!;
      return {
        ...asTransaction(row, asset),
        price: row.price * fx(asset),
        fee: row.fee * fx(asset),
      };
    }),
    historicalPrices: selected.flatMap((a) =>
      quotes(a).map((close, i) => ({
        priceDate: dates[i],
        instrumentId: a.i + 1,
        currency: "THB",
        close: close * fx(a),
      })),
    ),
    benchmarkSymbol: benchmark.symbol,
    benchmarkInstrumentId: benchmark.i + 1,
  });
  const monthly = Array.from(buildPortfolioMonthlyReturns(timeline), ([month, portfolio]) => {
    const from = dates.findIndex((d) => d.startsWith(month) && d >= timeline.baselineDate!);
    const end = dates.map((date) => date.slice(0, 7)).lastIndexOf(month);
    const index = calculateBenchmarkReturnPercent(benchmarkPrices[from], benchmarkPrices[end]);
    return { month, portfolio, index };
  });
  return { monthly, timeline };
}
