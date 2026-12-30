import DashboardPage from "@/app/dashboard-page";

export const dynamic = "force-dynamic";

export default async function HoldingsPage({
  params,
}: {
  params: Promise<{ portfolioKey: string }>;
}) {
  const { portfolioKey } = await params;
  return <DashboardPage portfolioKey={portfolioKey} holdingsOnly />;
}
