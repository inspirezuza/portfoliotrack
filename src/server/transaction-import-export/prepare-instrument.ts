import { instrumentInputSchema, type InstrumentInput } from "@/lib/validation/instrument";
import type { ParsedTransactionExcelRow } from "@/lib/transactions/excel";
import {
  getCreateInstrumentKey,
  getFallbackInstrumentInput,
  getOptionalCellString,
  normalizeLookupValue,
} from "./import-helpers";
import type { PendingImportInstrument } from "./types";

export async function prepareImportInstrument(
  row: ParsedTransactionExcelRow,
  lookup?: (input: InstrumentInput) => Promise<InstrumentInput | null>,
) {
  const symbol = getOptionalCellString(row.values.symbol);
  const providerSymbol = getOptionalCellString(row.values.providerSymbol);

  if (symbol.length === 0 && providerSymbol.length === 0) {
    return {
      instrument: null,
      error: "Symbol or Provider Symbol is required when Instrument Action is CREATE.",
    };
  }

  const baseInput = {
    symbol: symbol || providerSymbol,
    displayName: getOptionalCellString(row.values.displayName),
    market: normalizeLookupValue(row.values.market),
    instrumentType: normalizeLookupValue(row.values.instrumentType),
    currency: normalizeLookupValue(row.values.currency),
    providerSymbol,
  };
  const yahooInput = await lookup?.(baseInput);
  const parsedInput = instrumentInputSchema.safeParse(
    yahooInput ?? getFallbackInstrumentInput(baseInput),
  );

  if (!parsedInput.success) {
    const fieldError = Object.values(parsedInput.error.flatten().fieldErrors)
      .flatMap((messages) => messages ?? [])
      .find(Boolean);

    return {
      instrument: null,
      error: fieldError ?? "New instrument input is invalid.",
    };
  }

  const createInstrumentKey = getCreateInstrumentKey(parsedInput.data);

  return {
    instrument: {
      id: null,
      symbol: parsedInput.data.symbol,
      displayName: parsedInput.data.displayName,
      market: parsedInput.data.market,
      instrumentType: parsedInput.data.instrumentType,
      currency: parsedInput.data.currency,
      providerSymbol: parsedInput.data.providerSymbol,
      createInstrumentInput: parsedInput.data,
      createInstrumentKey,
      positionInstrumentId: null,
    } satisfies PendingImportInstrument,
    error: null,
  };
}
