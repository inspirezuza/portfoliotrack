import Link from "next/link";
import { Glyph, PortfolioChoice } from "@/components/app-shell";
import { Overview } from "@/components/dashboard-page/overview";
import { DeferredHoldingsAllocationChart } from "@/components/dashboard-deferred-widgets";
import { PortfolioUnavailable } from "@/components/portfolio-unavailable";
import {
  DashboardMainCharts,
  DashboardMarketBenchmarksSection,
} from "@/components/dashboard-page/charts-sections";
import {
  formatAgeLabel,
  formatCacheDateParts,
  formatDashboardMoney,
  formatSummaryMoney,
  getValueTone,
} from "@/components/dashboard-page/formatting";
import { DashboardHoldingsPreviewCard } from "@/components/dashboard-page/holdings-preview-card";
import { DashboardHoldingsSection } from "@/components/dashboard-page/holdings-section";
import { DashboardPriceHealthCard } from "@/components/dashboard-page/price-health-card";
import { redirect } from "next/navigation";
import { appendSearchParams, buildRefreshMessage } from "@/components/dashboard-page/refresh";
import { MarketRefreshStatus } from "@/components/market-refresh-status";
import { PendingSubmitButton } from "@/components/pending-submit-button";
import { isAdminAuthenticated } from "@/lib/auth/admin";
import {
  getPortfolioDashboardPath,
  getPortfolioHoldingsPath,
  getPortfolioTransactionsPath,
  parsePortfolioRouteKey,
} from "@/lib/portfolio/paths";
import { getPagePortfolioSelection, isAllPortfoliosSelection } from "@/lib/portfolio/selection";
import { getUiCopy } from "@/lib/ui/copy";
import { getServerUiLanguage } from "@/lib/ui/server";
import { getUiLocale } from "@/lib/ui/translations";
import { getDashboardOverview } from "@/server/dashboard";

type DashboardPageProps = {
  holdingsOnly?: boolean;
  portfolioKey?: string | null;
  searchParams?: Promise<{
    refresh?: string;
    eventAt?: string;
    refreshedAt?: string;
    quoteCount?: string;
    issueCount?: string;
    message?: string;
    runId?: string;
  }>;
};

const DEFAULT_DISPLAY_CURRENCY = "THB";

export default async function DashboardPage({
  portfolioKey,
  searchParams,
  holdingsOnly = false,
}: DashboardPageProps) {
  // These reads are independent; collapse their latency instead of awaiting in series.
  const [language, isAdmin, resolvedSearchParams, selection] = await Promise.all([
    getServerUiLanguage(),
    isAdminAuthenticated(),
    Promise.resolve(searchParams).then((value) => value ?? {}),
    getPagePortfolioSelection({ portfolioKey }),
  ]);
  if ("unavailable" in selection) return <PortfolioUnavailable resetAt={selection.resetAt} />;
  const { portfolios, selectedPortfolio } = selection;
  const copy = getUiCopy(language);
  const locale = getUiLocale(language);
  const selectedPortfolioDashboardPath = appendSearchParams(
    holdingsOnly
      ? getPortfolioHoldingsPath(selectedPortfolio.key)
      : getPortfolioDashboardPath(selectedPortfolio.key),
    resolvedSearchParams,
  );

  if (portfolioKey != null) {
    const routePortfolioKey = parsePortfolioRouteKey(portfolioKey);

    if (routePortfolioKey !== selectedPortfolio.key) {
      redirect(selectedPortfolioDashboardPath);
    }

    // The remembered-selection cookie is persisted by the proxy (src/proxy.ts)
    // on this same response, so no extra redirect through
    // /api/portfolio-selection is needed.
  }

  const isAggregatePortfolio = isAllPortfoliosSelection(selectedPortfolio);
  const selectedPortfolioName = isAggregatePortfolio
    ? copy.shell.allPortfolios
    : selectedPortfolio.name;
  const dashboardScope = isAggregatePortfolio
    ? { portfolioIds: portfolios.map((portfolio) => portfolio.id) }
    : { portfolioId: selectedPortfolio.id };
  // Only the above-the-fold overview is awaited here; the heavy chart payload
  // streams in via <DashboardMainCharts> / <DashboardMarketBenchmarksSection>.
  const { summary, holdingsSnapshot, marketData, performanceSummary, holdingTrends } =
    await getDashboardOverview(dashboardScope);
  const refreshMessage = buildRefreshMessage(resolvedSearchParams, copy.dashboard);
  const refreshRunId = (() => {
    const runId = Number(resolvedSearchParams.runId);

    return Number.isInteger(runId) && runId > 0 ? runId : null;
  })();
  const marketCurrency =
    summary.openPositionCurrency ?? holdingsSnapshot.valuationCurrency ?? DEFAULT_DISPLAY_CURRENCY;
  const marketValueLabel = formatSummaryMoney(summary, "totalMarketValue", locale, copy.shared);
  const latestPriceLabel = formatCacheDateParts(
    marketData.latestMarketDataAsOf,
    locale,
    copy.dashboard.noPriceCache,
  );
  const priceFreshnessLabel = marketData.latestMarketDataAsOf
    ? marketData.isPriceDataStale
      ? copy.dashboard.stale(formatAgeLabel(marketData.priceAgeMinutes, copy.dashboard))
      : formatAgeLabel(marketData.priceAgeMinutes, copy.dashboard)
    : copy.dashboard.noPriceCache;

  const th = language === "TH";
  const chartProps = { scope: dashboardScope, language, performanceSummary };
  const { holdings } = holdingsSnapshot;
  const daily = holdings.map((row) =>
    row.currency === marketCurrency ? row.oneDayGain : row.oneDayGainInValuationCurrency,
  );
  const change = daily.some((v) => v == null)
    ? null
    : daily.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  const realizedCurrency =
    summary.realizedBreakdown.length === 1
      ? summary.realizedBreakdown[0].currency
      : holdingsSnapshot.valuationCurrency;
  const money = (value: number | null, currency = marketCurrency) =>
    formatDashboardMoney(value, currency, locale, "—");
  const metric = (label: string, value: string, amount: number | null = null) => (
    <div>
      <dt>{label}</dt>
      <dd className={"value-" + getValueTone(amount)}>{value}</dd>
    </div>
  );
  const totals = (
    <dl className="pt-panel pt-metrics">
      {metric(
        th ? "เงินลงทุนสุทธิ" : copy.charts.benchmark.absoluteSummary.netInvested,
        money(performanceSummary.netInvested, performanceSummary.currency ?? marketCurrency),
      )}
      {metric(
        copy.dashboard.realizedPnl,
        money(summary.totalRealizedPnl, realizedCurrency),
        summary.totalRealizedPnl,
      )}
      {metric(copy.dashboard.fees, money(holdingsSnapshot.totalFees, realizedCurrency))}
    </dl>
  );
  return (
    <section className="workstation-page">
      <div className="pt-heading">
        <div>
          <h1>{holdingsOnly ? (th ? "สินทรัพย์" : "Holdings") : th ? "ภาพรวม" : "Overview"}</h1>
          <PortfolioChoice />
        </div>
        <div>
          <span className="pt-asof" title={priceFreshnessLabel}>
            <i data-old={marketData.isPriceDataStale} />
            {latestPriceLabel.date} {latestPriceLabel.time}
          </span>
          {isAdmin && !isAggregatePortfolio ? (
            <>
              <form action="/api/market-data/refresh" method="post" className="refresh-form">
                <input
                  type="hidden"
                  name="redirectTo"
                  value={getPortfolioDashboardPath(selectedPortfolio.key)}
                />
                <PendingSubmitButton
                  className="secondary-button pt-refresh"
                  pendingLabel={copy.dashboard.refreshing}
                >
                  <Glyph name="refresh" />
                  <span className="sr-only">{copy.dashboard.refreshPrices}</span>
                </PendingSubmitButton>
              </form>
              <Link
                prefetch={false}
                className="primary-button pt-add"
                aria-label={th ? "เพิ่มธุรกรรม" : "Add transaction"}
                href={getPortfolioTransactionsPath(selectedPortfolio.key) + "#new-trade"}
              >
                <Glyph name="plus" />
                <span>{th ? "เพิ่มธุรกรรม" : "Add transaction"}</span>
              </Link>
            </>
          ) : null}
        </div>
      </div>
      {refreshMessage ? (
        <article className={`status-banner status-banner-${refreshMessage.tone}`}>
          <div>
            <p className="status-banner-title">{refreshMessage.title}</p>
            <p className="status-banner-copy">{refreshMessage.body}</p>
          </div>
        </article>
      ) : null}

      {refreshRunId != null && !isAggregatePortfolio ? (
        <MarketRefreshStatus language={language} runId={refreshRunId} />
      ) : null}

      {holdingsOnly ? (
        <>
          {totals}
          <DashboardHoldingsSection
            canEdit={isAdmin}
            canRefresh={isAdmin && !isAggregatePortfolio}
            copy={copy}
            holdingsSnapshot={holdingsSnapshot}
            language={language}
            locale={locale}
            selectedPortfolioName={selectedPortfolioName}
            summary={summary}
          />
        </>
      ) : (
        <Overview
          th={th}
          label={th ? "มูลค่าพอร์ตรวม" : "Total portfolio value"}
          value={marketValueLabel}
          valueChart={<DashboardMainCharts {...chartProps} />}
          comparison={<DashboardMainCharts {...chartProps} comparison />}
          metrics={
            <dl className="pt-metrics">
              {metric(
                copy.dashboard.costBasis,
                formatSummaryMoney(summary, "totalCostBasis", locale, copy.shared),
              )}
              {metric(
                th ? "กำไรขาดทุนคงค้าง" : copy.dashboard.unrealizedPnl,
                formatSummaryMoney(summary, "totalUnrealizedPnl", locale, copy.shared),
                summary.totalUnrealizedPnl,
              )}
              {metric(th ? "กำไรขาดทุนรายวัน" : "Day change", money(change), change)}
            </dl>
          }
          allocation={<DeferredHoldingsAllocationChart holdings={holdings} language={language} />}
        >
          {totals}
          <DashboardHoldingsPreviewCard
            holdings={holdings}
            trends={holdingTrends}
            portfolioKey={selectedPortfolio.key}
            th={th}
            locale={locale}
            currency={marketCurrency}
          />
          <DashboardMarketBenchmarksSection scope={dashboardScope} language={language} />
          <DashboardPriceHealthCard
            closedPositionCount={holdingsSnapshot.closedPositionCount}
            copy={copy}
            latestMarketDataAsOf={marketData.latestMarketDataAsOf}
            latestPriceLabel={latestPriceLabel}
            missingPricePositionCount={summary.missingPricePositionCount}
            pricedPositionCount={summary.pricedPositionCount}
            priceFreshnessLabel={priceFreshnessLabel}
            refreshRedirectPath={getPortfolioDashboardPath(selectedPortfolio.key)}
            showRefresh={false}
          />
        </Overview>
      )}
    </section>
  );
}
