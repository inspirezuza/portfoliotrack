import { getRememberedPortfolioKey } from "@/lib/portfolio/selection";
import { getPortfolioHoldingsPath } from "@/lib/portfolio/paths";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function HoldingsPage() {
  redirect(getPortfolioHoldingsPath((await getRememberedPortfolioKey()) ?? "all"));
}
