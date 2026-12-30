import { getUtcDateTime } from "@/lib/charts/time-axis";
import {
  calculateSelectionChange,
  selectVisibleTimeframePoints,
} from "@/components/benchmark-chart/chart-data";
import type {
  ActivePerformancePoint,
  ChartPoint,
  PerformanceMode,
  ReturnBasis,
  TimeframeKey,
} from "@/components/benchmark-chart/types";

export type SelectionRange = {
  startDate: string;
  endDate: string;
};

export const TIMEFRAME_OPTIONS: TimeframeKey[] = [
  "1D",
  "5D",
  "1W",
  "1M",
  "3M",
  "6M",
  "YTD",
  "1Y",
  "3Y",
  "5Y",
  "ALL",
];

export const PERFORMANCE_MODE_OPTIONS: PerformanceMode[] = ["INDEXED", "GAP", "DRAWDOWN"];
export const RETURN_BASIS_OPTIONS: ReturnBasis[] = ["TWR", "MWR", "ABSOLUTE"];

export function getVisibleSeries(series: ActivePerformancePoint[], timeframe: TimeframeKey) {
  // Append the live intraday tail so long timeframes end at today's value rather
  // than freezing at the last daily close while the session is still open. The
  // readout cards derive from this series' latest point, so they stay in sync.
  return selectVisibleTimeframePoints({ appendLiveTail: true, points: series, timeframe });
}

export function getSelectionPoints(data: ChartPoint[], selection: SelectionRange | null) {
  if (selection == null) {
    return null;
  }

  const startTime = getUtcDateTime(selection.startDate);
  const endTime = getUtcDateTime(selection.endDate);
  const minTime = Math.min(startTime, endTime);
  const maxTime = Math.max(startTime, endTime);
  const startPoint = data.find((point) => getUtcDateTime(point.date) === minTime) ?? null;
  const endPoint = data.find((point) => getUtcDateTime(point.date) === maxTime) ?? null;

  if (startPoint == null || endPoint == null) {
    return null;
  }

  return {
    startPoint,
    endPoint,
  };
}

export function hasSelectionSpan(points: ReturnType<typeof getSelectionPoints>) {
  return points != null && points.startPoint.date !== points.endPoint.date;
}

export function getSelectionChangeSummary({
  points,
  returnBasis,
}: {
  points: ReturnType<typeof getSelectionPoints>;
  returnBasis: ReturnBasis;
}) {
  if (points == null) {
    return {
      portfolioChange: null,
      benchmarkChange: null,
      gap: null,
    };
  }

  const portfolioChange = calculateSelectionChange({
    startPoint: points.startPoint,
    endPoint: points.endPoint,
    key: "portfolio",
    returnBasis,
  });
  const benchmarkChange = calculateSelectionChange({
    startPoint: points.startPoint,
    endPoint: points.endPoint,
    key: "benchmark",
    returnBasis,
  });

  return {
    portfolioChange,
    benchmarkChange,
    gap:
      portfolioChange == null || benchmarkChange == null ? null : portfolioChange - benchmarkChange,
  };
}
