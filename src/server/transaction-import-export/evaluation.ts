import "server-only";

import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/runtime";
import { instruments, transactions } from "@/lib/db/schema";
import type { ParsedTransactionExcelRow } from "@/lib/transactions/excel";
import { buildCreateInstrument } from "./instrument-create";
import { evaluateRows } from "./evaluate-rows";
export { MAX_TRANSACTION_IMPORT_ROWS, type TransactionImportEvaluation } from "./evaluate-rows";

async function getImportContext(portfolioId: number) {
  const instrumentRows = db
    .select({
      id: instruments.id,
      symbol: instruments.symbol,
      displayName: instruments.displayName,
      market: instruments.market,
      instrumentType: instruments.instrumentType,
      currency: instruments.currency,
      providerSymbol: instruments.providerSymbol,
    })
    .from(instruments)
    .orderBy(asc(instruments.symbol));

  const transactionRows = db
    .select({
      id: transactions.id,
      instrumentId: transactions.instrumentId,
      tradeDate: transactions.tradeDate,
      side: transactions.side,
      broker: transactions.broker,
      quantity: transactions.quantity,
      price: transactions.price,
      fee: transactions.fee,
      notes: transactions.notes,
      createdAt: transactions.createdAt,
    })
    .from(transactions)
    .where(eq(transactions.portfolioId, portfolioId))
    .orderBy(asc(transactions.tradeDate), asc(transactions.createdAt), asc(transactions.id));

  return {
    instruments: await instrumentRows,
    transactions: await transactionRows,
  };
}

export function buildEvaluation(parsedRows: ParsedTransactionExcelRow[], portfolioId: number) {
  return evaluateRows(parsedRows, () => getImportContext(portfolioId), buildCreateInstrument);
}
