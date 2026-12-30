"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency, formatPercentRatio } from "@/lib/format";
import { getUiCopy } from "@/lib/ui/copy";
import { getUiLocale, type UiLanguage } from "@/lib/ui/translations";

type AllocationHolding = {
  instrumentId: number;
  market: string;
  instrumentType: string;
  symbol: string;
  displayName: string;
  currency: string;
  valuationCurrency: string;
  totalCost: number;
  totalCostInValuationCurrency: number | null;
  marketValue: number | null;
  marketValueInValuationCurrency: number | null;
  portfolioWeight: number | null;
};

type HoldingsAllocationChartProps = {
  holdings: AllocationHolding[];
  language: UiLanguage;
};

type AllocationSlice = {
  id: string;
  symbol: string;
  displayName: string;
  currency: string;
  value: number;
  weight: number;
  color: string;
};

type AllocationTooltipProps = {
  active?: boolean;
  language: UiLanguage;
  payload?: Array<{
    payload?: AllocationSlice;
  }>;
};

const HOLDING_COLORS = ["#ff692e", "#5476ec", "#22b7a3", "#ffbc48", "#9b83e9", "#c0c9d7"];

const MAX_PRIMARY_SLICES = 5;

function getHoldingChartValue(holding: AllocationHolding, useValuationCurrency: boolean) {
  if (useValuationCurrency) {
    const value = holding.marketValueInValuationCurrency ?? holding.totalCostInValuationCurrency;

    return value == null
      ? null
      : {
          currency: holding.valuationCurrency,
          value,
        };
  }

  return {
    currency: holding.currency,
    value: holding.marketValue ?? holding.totalCost,
  };
}

function buildAllocationSlices(
  holdings: AllocationHolding[],
  language: UiLanguage,
  byMarket: boolean,
) {
  const copy = getUiCopy(language).holdings.allocation;
  const useValuationCurrency = new Set(holdings.map((holding) => holding.currency)).size > 1;
  const chartHoldings = holdings
    .map((holding) => {
      const chartValue = getHoldingChartValue(holding, useValuationCurrency);

      return chartValue == null
        ? null
        : {
            ...holding,
            chartCurrency: chartValue.currency,
            chartValue: chartValue.value,
          };
    })
    .filter((holding): holding is NonNullable<typeof holding> => holding != null)
    .filter((holding) => holding.chartValue > 0)
    .sort((left, right) => right.chartValue - left.chartValue);
  const totalValue = chartHoldings.reduce((total, holding) => total + holding.chartValue, 0);

  if (totalValue <= 0) {
    return [];
  }

  const groups = new Map<string, (typeof chartHoldings)[number]>();
  if (byMarket) {
    for (const holding of chartHoldings) {
      const key = holding.instrumentType === "DR" ? "DR" : holding.market;
      const group = groups.get(key);
      if (group) group.chartValue += holding.chartValue;
      else groups.set(key, { ...holding, symbol: key, displayName: key });
    }
  }
  const items = byMarket
    ? [...groups.values()].sort((a, b) => b.chartValue - a.chartValue)
    : chartHoldings;
  const primaryHoldings = items.slice(0, MAX_PRIMARY_SLICES);
  const otherHoldings = items.slice(MAX_PRIMARY_SLICES);
  const slices = primaryHoldings.map((holding, index) => ({
    id: String(holding.instrumentId),
    symbol: holding.symbol,
    displayName: holding.displayName,
    currency: holding.chartCurrency,
    value: holding.chartValue,
    weight: holding.chartValue / totalValue,
    color: HOLDING_COLORS[index % HOLDING_COLORS.length],
  }));

  if (otherHoldings.length > 0) {
    const otherValue = otherHoldings.reduce((total, holding) => total + holding.chartValue, 0);

    slices.push({
      id: "other",
      symbol: copy.other,
      displayName: copy.positions(otherHoldings.length),
      currency: primaryHoldings[0]?.chartCurrency ?? otherHoldings[0].chartCurrency,
      value: otherValue,
      weight: otherValue / totalValue,
      color: HOLDING_COLORS[MAX_PRIMARY_SLICES],
    });
  }

  return slices;
}

function AllocationTooltip({ active, language, payload }: AllocationTooltipProps) {
  const slice = payload?.[0]?.payload;
  const copy = getUiCopy(language).holdings.allocation;
  const locale = getUiLocale(language);

  if (!active || slice == null) {
    return null;
  }

  return (
    <div className="chart-tooltip allocation-tooltip">
      <span>{slice.displayName}</span>
      <strong>{slice.symbol}</strong>
      <em>{formatCurrency(slice.value, { currency: slice.currency, locale })}</em>
      <em>
        {formatPercentRatio(slice.weight, { locale })} {copy.ofHoldings}
      </em>
    </div>
  );
}

export function HoldingsAllocationChart({ holdings, language }: HoldingsAllocationChartProps) {
  const copy = getUiCopy(language).holdings.allocation;
  const locale = getUiLocale(language);
  const th = language === "TH";
  const [byMarket, setByMarket] = useState(false);
  const slices = useMemo(
    () => buildAllocationSlices(holdings, language, byMarket),
    [holdings, language, byMarket],
  );

  return (
    <section className="pt-panel pt-allocation" aria-label={copy.ariaLabel}>
      <div className="pt-between">
        <h2>{th ? "สัดส่วนพอร์ต" : "Allocation"}</h2>
        <select
          aria-label={th ? "จัดกลุ่ม" : "Group by"}
          value={byMarket ? "market" : "asset"}
          onChange={(e) => setByMarket(e.target.value === "market")}
        >
          <option value="asset">{th ? "สินทรัพย์" : "Asset"}</option>
          <option value="market">{th ? "ตลาด" : "Market"}</option>
        </select>
      </div>
      {slices.length === 0 ? (
        <p className="pt-pie-empty">
          {th ? "ยังไม่มีมูลค่าสินทรัพย์ให้แสดงสัดส่วน" : "No holdings with a value to show yet."}
        </p>
      ) : (
        <div className="pt-pie">
          <div className="pt-count">
            <b>{holdings.length}</b>
            <span>{th ? "สินทรัพย์" : "Assets"}</span>
          </div>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="symbol"
                cx="50%"
                cy="50%"
                innerRadius="72%"
                outerRadius="92%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={slices.length > 1 ? 3 : 0}
                stroke="none"
                strokeWidth={0}
                isAnimationActive={false}
              >
                {slices.map((slice) => (
                  <Cell key={slice.id} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip content={<AllocationTooltip language={language} />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      <ul className="pt-legend">
        {slices.map((slice) => (
          <li key={slice.id}>
            <span style={{ background: slice.color }} aria-hidden="true" />
            <div>
              {!byMarket && slice.id !== "other" ? (
                <Link prefetch={false} href={"/assets/" + encodeURIComponent(slice.symbol)}>
                  {slice.symbol}
                </Link>
              ) : (
                <strong>{slice.symbol}</strong>
              )}
              <em>{formatPercentRatio(slice.weight, { locale })}</em>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
