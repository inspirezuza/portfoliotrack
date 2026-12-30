import { PortfolioUnavailable } from "@/components/portfolio-unavailable";
import { redirect } from "next/navigation";
import { getPortfolioDashboardPath } from "@/lib/portfolio/paths";
import { getPagePortfolioSelection } from "@/lib/portfolio/selection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const selection = await getPagePortfolioSelection();
  if ("unavailable" in selection) return <PortfolioUnavailable resetAt={selection.resetAt} />;
  const { selectedPortfolio } = selection;

  redirect(getPortfolioDashboardPath(selectedPortfolio.key));
}
