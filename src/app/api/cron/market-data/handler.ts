import { databaseUnavailableResponse, reportDatabaseOutage } from "@/lib/db/availability";
import { NextResponse } from "next/server";
import { isAuthorizedGitHubActionsCronRequest } from "@/lib/auth/github-actions-oidc";
import { getPortfoliosEnsuringDefault } from "@/server/portfolios";
import { scheduleMarketRefreshWorker } from "@/server/market-refresh-batches";
import {
  startDailyAutoMarketRefresh,
  type DailyAutoRefreshResponse,
} from "@/server/market-refresh";

export const MARKET_REFRESH_CRON_SLOTS = new Map([
  ["1200", "12:00"],
  ["1700", "17:00"],
  ["2200", "22:00"],
  ["0500", "05:00"],
]);

type PortfolioRefreshResult = {
  portfolioId: number;
  portfolioName: string;
  result: DailyAutoRefreshResponse;
};

function jsonErrorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status },
  );
}

function getCronSecret() {
  const secret = process.env.CRON_SECRET?.trim();

  return secret === "" ? undefined : secret;
}

async function isAuthorizedCronRequest(request: Request, secret: string) {
  if (request.headers.get("authorization") === `Bearer ${secret}`) {
    return true;
  }

  return isAuthorizedGitHubActionsCronRequest(request);
}

function getAggregateStatus(results: PortfolioRefreshResult[]) {
  if (results.some(({ result }) => result.status === "failed")) {
    return "failed";
  }

  if (results.some(({ result }) => result.status === "success")) {
    return "success";
  }

  if (results.some(({ result }) => result.status === "started")) {
    return "started";
  }

  return "skipped";
}

function getValidatedSlot(slot: string) {
  return MARKET_REFRESH_CRON_SLOTS.has(slot) ? slot : null;
}

export async function handleMarketDataCronRequest(request: Request, slotInput: string) {
  const slot = getValidatedSlot(slotInput);

  if (slot == null) {
    return jsonErrorResponse("INVALID_CRON_SLOT", "Market data cron slot is not supported.", 404);
  }

  const secret = getCronSecret();

  if (secret == null) {
    return jsonErrorResponse("CRON_SECRET_MISSING", "CRON_SECRET is not configured.", 500);
  }

  if (!(await isAuthorizedCronRequest(request, secret))) {
    return jsonErrorResponse("UNAUTHORIZED", "Cron authorization failed.", 401);
  }

  try {
    const portfolios = await getPortfoliosEnsuringDefault();
    const results: PortfolioRefreshResult[] = [];

    for (const portfolio of portfolios) {
      const result = await startDailyAutoMarketRefresh({
        portfolioId: portfolio.id,
        refreshSlot: slot,
      });

      if (result.runId != null) {
        scheduleMarketRefreshWorker(request, result.runId);
      }

      results.push({
        portfolioId: portfolio.id,
        portfolioName: portfolio.name,
        result,
      });
    }

    return NextResponse.json({
      status: getAggregateStatus(results),
      refreshedAt: new Date().toISOString(),
      refreshSlot: slot,
      scheduledTimeThailand: MARKET_REFRESH_CRON_SLOTS.get(slot),
      timeZone: "Asia/Bangkok",
      portfolios: results,
    });
  } catch (error) {
    if (reportDatabaseOutage(error)) return databaseUnavailableResponse();
    console.error("Scheduled market data refresh failed", error);
    return jsonErrorResponse("INTERNAL_ERROR", "Scheduled market data refresh failed.", 500);
  }
}
