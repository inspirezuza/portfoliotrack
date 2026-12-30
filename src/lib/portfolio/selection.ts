import "server-only";

import { cookies } from "next/headers";
import { networkAllowanceReset, reportDatabaseOutage } from "@/lib/db/availability";
import {
  ALL_PORTFOLIOS_SELECTION_KEY,
  PORTFOLIO_COOKIE_KEY,
  parsePortfolioRouteKey,
} from "@/lib/portfolio/paths";
import { getPortfoliosEnsuringDefault, type PortfolioListItem } from "@/server/portfolios";

export { PORTFOLIO_COOKIE_KEY };

export type SinglePortfolioSelection = PortfolioListItem & {
  kind: "single";
  key: string;
};

export type AllPortfoliosSelection = {
  kind: "all";
  key: typeof ALL_PORTFOLIOS_SELECTION_KEY;
  id: null;
  name: "All portfolios";
  isDefault: false;
  createdAt: null;
  updatedAt: null;
};

export type SelectedPortfolio = SinglePortfolioSelection | AllPortfoliosSelection;

export type PortfolioSelection = {
  portfolios: PortfolioListItem[];
  selectedPortfolio: SelectedPortfolio;
};

export class AggregatePortfolioSelectionError extends Error {
  readonly code = "AGGREGATE_PORTFOLIO_SELECTION";

  constructor() {
    super("Choose a specific portfolio before making this change.");
    this.name = "AggregatePortfolioSelectionError";
  }
}

function toSinglePortfolioSelection(portfolio: PortfolioListItem): SinglePortfolioSelection {
  return {
    ...portfolio,
    kind: "single",
    key: String(portfolio.id),
  };
}

export function getAllPortfoliosSelection(): AllPortfoliosSelection {
  return {
    kind: "all",
    key: ALL_PORTFOLIOS_SELECTION_KEY,
    id: null,
    name: "All portfolios",
    isDefault: false,
    createdAt: null,
    updatedAt: null,
  };
}

export function isAllPortfoliosSelection(
  selectedPortfolio: SelectedPortfolio,
): selectedPortfolio is AllPortfoliosSelection {
  return selectedPortfolio.kind === "all";
}

export async function getSelectedPortfolioId() {
  const selection = await getPortfolioSelection();

  if (isAllPortfoliosSelection(selection.selectedPortfolio)) {
    throw new AggregatePortfolioSelectionError();
  }

  return selection.selectedPortfolio.id;
}

export async function getRememberedPortfolioKey() {
  const cookieStore = await cookies();
  return parsePortfolioRouteKey(cookieStore.get(PORTFOLIO_COOKIE_KEY)?.value);
}

// Only page rendering can fall back. API and mutation paths must never infer
// an empty or aggregate portfolio from an unavailable database.
export async function getPagePortfolioSelection(options?: { portfolioKey?: string | null }) {
  try {
    return await getPortfolioSelection(options);
  } catch (error) {
    if (!reportDatabaseOutage(error)) throw error;
    return { unavailable: true, resetAt: networkAllowanceReset(error) } as const;
  }
}

export async function getPortfolioSelection({
  portfolioKey,
}: {
  portfolioKey?: string | null;
} = {}): Promise<PortfolioSelection> {
  const routePortfolioKey = parsePortfolioRouteKey(portfolioKey);
  // The remembered-key cookie read and the portfolios fetch are independent, so
  // run them together instead of serialising the round-trips.
  const [rememberedPortfolioKey, portfolios] = await Promise.all([
    portfolioKey == null ? getRememberedPortfolioKey() : Promise.resolve(routePortfolioKey),
    getPortfoliosEnsuringDefault(),
  ]);
  const selectedPortfolioKey = portfolioKey == null ? rememberedPortfolioKey : routePortfolioKey;

  if (selectedPortfolioKey === ALL_PORTFOLIOS_SELECTION_KEY || selectedPortfolioKey == null) {
    return {
      portfolios,
      selectedPortfolio: getAllPortfoliosSelection(),
    };
  }

  const selectedByKey =
    portfolios.find((portfolio) => String(portfolio.id) === selectedPortfolioKey) ?? null;

  if (selectedByKey == null) {
    return {
      portfolios,
      selectedPortfolio: getAllPortfoliosSelection(),
    };
  }

  return {
    portfolios,
    selectedPortfolio: toSinglePortfolioSelection(selectedByKey),
  };
}
