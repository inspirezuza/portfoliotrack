import {
  historicalPrices,
  intradayPrices,
  type HistoricalPrice,
  type IntradayPrice,
} from "./schema";

// Keep storage metadata off the wire for chart and valuation reads. Asset
// detail additionally displays the daily price source.
export const dailyPriceColumns = {
  instrumentId: historicalPrices.instrumentId,
  priceDate: historicalPrices.priceDate,
  close: historicalPrices.close,
  currency: historicalPrices.currency,
};

export const intradayPriceColumns = {
  instrumentId: intradayPrices.instrumentId,
  observedAt: intradayPrices.observedAt,
  interval: intradayPrices.interval,
  close: intradayPrices.close,
  currency: intradayPrices.currency,
};

export type DailyPrice = Pick<HistoricalPrice, keyof typeof dailyPriceColumns>;
export type IntradayBar = Pick<IntradayPrice, keyof typeof intradayPriceColumns>;
