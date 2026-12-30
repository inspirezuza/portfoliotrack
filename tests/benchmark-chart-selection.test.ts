import assert from "node:assert/strict";
import test from "node:test";
import {
  PERFORMANCE_MODE_OPTIONS,
  RETURN_BASIS_OPTIONS,
  TIMEFRAME_OPTIONS,
  getSelectionChangeSummary,
  getSelectionPoints,
  getVisibleSeries,
  hasSelectionSpan,
  type SelectionRange,
} from "../src/components/benchmark-chart/chart-selection";
import type { ActivePerformancePoint, ChartPoint } from "../src/components/benchmark-chart/types";

type TestInterval = ActivePerformancePoint["interval"];

function createPerformancePoint(
  date: string,
  interval: TestInterval = undefined,
): ActivePerformancePoint {
  return {
    benchmarkIndex: 100,
    benchmarkReturnPercent: 0,
    date,
    interval,
    portfolioIndex: 100,
    portfolioReturnPercent: 0,
  };
}

function createChartPoint(date: string, overrides: Partial<ChartPoint> = {}): ChartPoint {
  const time = Date.parse(date);

  return {
    benchmarkChangeFromRangeStart: null,
    benchmarkDisplay: 100,
    benchmarkDrawdown: 0,
    benchmarkRaw: 100,
    benchmarkReturn: 0,
    benchmarkReturnPercent: 0,
    date,
    gap: 0,
    annualized: false,
    portfolioChangeFromRangeStart: null,
    portfolioDisplay: 100,
    portfolioDrawdown: 0,
    portfolioRaw: 100,
    portfolioReturn: 0,
    portfolioReturnPercent: 0,
    time,
    timestamp: time,
    ...overrides,
  };
}

test("benchmark chart option lists preserve visible control ordering", () => {
  assert.deepEqual(TIMEFRAME_OPTIONS, [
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
  ]);
  assert.deepEqual(PERFORMANCE_MODE_OPTIONS, ["INDEXED", "GAP", "DRAWDOWN"]);
  assert.deepEqual(RETURN_BASIS_OPTIONS, ["TWR", "MWR", "ABSOLUTE"]);
});

test("benchmark chart selection helpers preserve timeframe and reversed drag behavior", () => {
  const series = [
    createPerformancePoint("2026-01-01T00:00:00.000Z"),
    createPerformancePoint("2026-05-01T00:00:00.000Z"),
    createPerformancePoint("2026-05-27T00:00:00.000Z"),
  ];
  const visibleSeries = getVisibleSeries(series, "1M");

  assert.deepEqual(
    visibleSeries.map((point) => point.date),
    ["2026-05-01T00:00:00.000Z", "2026-05-27T00:00:00.000Z"],
  );

  const chartData = series.map((point) => createChartPoint(point.date));
  const reversedSelection: SelectionRange = {
    startDate: "2026-05-27T00:00:00.000Z",
    endDate: "2026-05-01T00:00:00.000Z",
  };
  const points = getSelectionPoints(chartData, reversedSelection);

  assert.equal(points?.startPoint.date, "2026-05-01T00:00:00.000Z");
  assert.equal(points?.endPoint.date, "2026-05-27T00:00:00.000Z");
  assert.equal(hasSelectionSpan(points), true);
  assert.equal(
    hasSelectionSpan(
      getSelectionPoints(chartData, {
        startDate: "2026-05-27T00:00:00.000Z",
        endDate: "2026-05-27T00:00:00.000Z",
      }),
    ),
    false,
  );
  assert.equal(getSelectionPoints(chartData, null), null);
});

test("benchmark chart long timeframes append the live intraday tail past the last daily close", () => {
  // Daily TWR points through Fri, then today's open session has only intraday
  // bars (no daily close yet) — the long-timeframe series should end at the live
  // value so the chart and the latest-point readout cards stay in sync.
  const series = [
    createPerformancePoint("2026-06-10T00:00:00.000Z", "1d"),
    createPerformancePoint("2026-06-11T00:00:00.000Z", "1d"),
    createPerformancePoint("2026-06-12T00:00:00.000Z", "1d"),
    createPerformancePoint("2026-06-15T05:30:00.000Z", "1h"),
    createPerformancePoint("2026-06-15T05:56:00.000Z", "5m"),
  ];

  assert.deepEqual(
    getVisibleSeries(series, "ALL").map((point) => point.date),
    [
      "2026-06-10T00:00:00.000Z",
      "2026-06-11T00:00:00.000Z",
      "2026-06-12T00:00:00.000Z",
      "2026-06-15T05:56:00.000Z",
    ],
  );
  assert.deepEqual(
    getVisibleSeries(series, "1Y").map((point) => point.date),
    [
      "2026-06-10T00:00:00.000Z",
      "2026-06-11T00:00:00.000Z",
      "2026-06-12T00:00:00.000Z",
      "2026-06-15T05:56:00.000Z",
    ],
  );

  // No fresher intraday bar → the daily band is returned unchanged.
  const dailyOnly = [
    createPerformancePoint("2026-06-10T00:00:00.000Z", "1d"),
    createPerformancePoint("2026-06-11T00:00:00.000Z", "1d"),
    createPerformancePoint("2026-06-12T00:00:00.000Z", "1d"),
  ];
  assert.deepEqual(
    getVisibleSeries(dailyOnly, "ALL").map((point) => point.date),
    ["2026-06-10T00:00:00.000Z", "2026-06-11T00:00:00.000Z", "2026-06-12T00:00:00.000Z"],
  );
});

test("benchmark chart selection helper calculates portfolio, benchmark, and gap changes", () => {
  const startPoint = createChartPoint("2026-05-01T00:00:00.000Z", {
    benchmarkReturn: 4,
    benchmarkRaw: 104,
    portfolioReturn: 7,
    portfolioRaw: 107,
  });
  const endPoint = createChartPoint("2026-05-27T00:00:00.000Z", {
    benchmarkReturn: 9,
    benchmarkRaw: 109,
    portfolioReturn: 15,
    portfolioRaw: 115,
  });

  assert.deepEqual(
    getSelectionChangeSummary({
      points: { startPoint, endPoint },
      returnBasis: "ABSOLUTE",
    }),
    {
      benchmarkChange: 5,
      gap: 3,
      portfolioChange: 8,
    },
  );
  assert.deepEqual(getSelectionChangeSummary({ points: null, returnBasis: "TWR" }), {
    benchmarkChange: null,
    gap: null,
    portfolioChange: null,
  });
});
