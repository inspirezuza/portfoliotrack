import "server-only";

import YahooFinance from "yahoo-finance2";
import { withOperationTimeout } from "@/lib/async/timeout";
import {
  getInstrumentTypeFromYahooQuoteType,
  normalizeInstrumentType,
} from "@/lib/instruments/instrument-types";
import { getDrInstrumentType } from "@/lib/instruments/dr-metadata";
import type { InstrumentInput } from "@/lib/validation/instrument";
import type { ParsedTransactionExcelRow } from "@/lib/transactions/excel";
import {
  getMarket,
  getProviderSymbolCandidates,
  normalizeDisplaySymbol,
} from "@/server/transaction-import-export/import-helpers";

import { prepareImportInstrument } from "./prepare-instrument";

const INSTRUMENT_CREATE_QUOTE_TIMEOUT_MS = 4000;

const yahooFinance = new YahooFinance({
  suppressNotices: ["yahooSurvey"],
});

async function getYahooInstrumentInput({
  symbol,
  displayName,
  market,
  instrumentType,
  currency,
  providerSymbol,
}: {
  symbol: string;
  displayName: string;
  market: string;
  instrumentType: string;
  currency: string;
  providerSymbol: string;
}): Promise<InstrumentInput | null> {
  for (const candidateProviderSymbol of getProviderSymbolCandidates({
    symbol,
    providerSymbol,
    market,
  })) {
    try {
      const quote = await withOperationTimeout(
        yahooFinance.quote(candidateProviderSymbol, {
          fields: [
            "symbol",
            "currency",
            "exchange",
            "market",
            "quoteType",
            "shortName",
            "longName",
          ],
        }),
        {
          label: `Yahoo instrument create quote ${candidateProviderSymbol}`,
          timeoutMs: INSTRUMENT_CREATE_QUOTE_TIMEOUT_MS,
        },
      );

      if (!quote.symbol || !quote.currency) {
        continue;
      }

      const resolvedSymbol = normalizeDisplaySymbol(symbol || quote.symbol);
      const resolvedMarket = market || getMarket(quote.symbol, quote.exchange, quote.market);
      const quoteInstrumentType = getInstrumentTypeFromYahooQuoteType(quote.quoteType);
      const drInstrumentType = getDrInstrumentType({
        market: resolvedMarket,
        symbol: resolvedSymbol,
        instrumentType,
        providerSymbol: quote.symbol,
      });

      return {
        symbol: resolvedSymbol,
        displayName: displayName || quote.longName || quote.shortName || resolvedSymbol,
        market: resolvedMarket,
        instrumentType:
          drInstrumentType ?? (normalizeInstrumentType(instrumentType) || quoteInstrumentType),
        currency: currency || quote.currency,
        providerSymbol: quote.symbol.toUpperCase(),
      };
    } catch {
      continue;
    }
  }

  return null;
}

export function buildCreateInstrument(row: ParsedTransactionExcelRow) {
  return prepareImportInstrument(row, getYahooInstrumentInput);
}
