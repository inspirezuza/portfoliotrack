import type { ParsedTransactionExcelRow } from "./excel";
import { calculatePositions } from "@/lib/portfolio/positions";
import { transactionInputSchema } from "@/lib/validation/transaction";

// A single PortfolioTrack export represents one book. Assign transient IDs
// from symbols rather than trusting database-specific IDs from another catalog.
export function readStatement(rows: ParsedTransactionExcelRow[]) {
  if (!rows.length || rows.length > 5000) throw new Error("size");
  const symbols = new Map<string, number>();
  const instruments: { symbol: string; currency: string }[] = [];
  const transactions = rows.map(({ rowNumber, values }) => {
    const symbol = String(values.symbol ?? "")
      .trim()
      .toUpperCase();
    const currency = String(values.currency ?? "")
      .trim()
      .toUpperCase();
    if (!symbol || symbol.length > 24 || !/^[A-Z]{3}$/.test(currency))
      throw new Error("instrument");
    const instrumentId = symbols.get(symbol) ?? instruments.length + 1;
    if (!symbols.has(symbol)) {
      instruments.push({ symbol, currency });
      symbols.set(symbol, instrumentId);
    }
    if (instruments[instrumentId - 1].currency !== currency) throw new Error("currency");
    const input = transactionInputSchema.parse({
      instrumentId,
      side: values.side,
      tradeDate: values.tradeDate,
      quantity: values.quantity,
      price: values.price,
      fee: values.fee ?? 0,
      notes: null,
    });
    return { ...input, id: rowNumber, symbol, currency };
  });
  const sorted = [...transactions].sort(
    (a, b) => b.tradeDate.localeCompare(a.tradeDate) || b.id - a.id,
  );
  // Older exports may have a partial history or reverse ordering within a day.
  // Still allow inspection of the original transactions, never infer missing buys.
  let positions;
  try {
    positions = Array.from(calculatePositions(transactions).values()).map((p) => ({
      ...p,
      ...instruments[p.instrumentId - 1],
    }));
  } catch (error) {
    if (!(error instanceof Error && error.name === "InsufficientQuantityError")) throw error;
    positions = null;
  }
  return { transactions: sorted, positions };
}
