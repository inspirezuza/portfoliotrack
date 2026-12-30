import Link from "next/link";
import { Glyph } from "@/components/app-shell";
import { InstrumentLogo } from "@/components/instrument-logo";
import { formatCurrency, formatPercentRatio, formatQuantity } from "@/lib/format";
import { getPortfolioHoldingsPath } from "@/lib/portfolio/paths";
import type { HoldingRow } from "@/server/holdings";

function Spark({ prices }: { prices: number[] }) {
  if (prices.length < 2) return <>—</>;
  const max = Math.max(...prices),
    min = Math.min(...prices);
  const points = prices
    .map(
      (value, i) =>
        `${(i * 88) / (prices.length - 1)},${27 - (23 * (value - min)) / (max - min || 1)}`,
    )
    .join(" ");
  return (
    <svg
      className={prices[prices.length - 1] >= prices[0] ? "value-positive" : "value-negative"}
      width={88}
      height={32}
      viewBox="0 0 88 32"
      aria-hidden="true"
    >
      <polygon fill="currentColor" opacity={0.08} points={`0,32 ${points} 88,32`} />
      <polyline
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth={1.6}
        points={points}
      />
    </svg>
  );
}

export function DashboardHoldingsPreviewCard({
  holdings,
  trends,
  portfolioKey,
  th,
  locale,
  currency,
}: {
  holdings: HoldingRow[];
  trends: Record<number, number[]>;
  portfolioKey: string;
  th: boolean;
  locale: string;
  currency: string;
}) {
  const sorted = [...holdings]
    .sort((a, b) => (b.portfolioWeight ?? 0) - (a.portfolioWeight ?? 0))
    .slice(0, 5);
  const signed = (amount: number | null) =>
    amount == null ? "—" : (amount > 0 ? "+" : "") + formatPercentRatio(amount, { locale });
  const tone = (amount: number | null) =>
    amount == null ? "" : amount < 0 ? "value-negative" : "value-positive";
  const money = (value: number | null, unit = currency) =>
    value == null ? "—" : formatCurrency(value, { currency: unit, locale });
  return (
    <section className="pt-panel pt-leaders">
      <div className="pt-between">
        <h2>
          {th ? "สินทรัพย์ที่ถืออยู่" : "Top holdings"} <span>{holdings.length}</span>
        </h2>
        <Link prefetch={false} href={getPortfolioHoldingsPath(portfolioKey)}>
          {th ? "ดูทั้งหมด" : "View all"} <Glyph name="arrow" size={16} />
        </Link>
      </div>
      {sorted.length ? (
        <table>
          <thead>
            <tr>
              <th>{th ? "สินทรัพย์" : "Asset"}</th>
              <th>{th ? "ราคาล่าสุด" : "Price"}</th>
              <th>{th ? "วันนี้" : "Day"}</th>
              <th>{th ? "30 วันซื้อขาย" : "30 sessions"}</th>
              <th>{th ? "จำนวน" : "Quantity"}</th>
              <th>{th ? "มูลค่า" : "Market value"}</th>
              <th>{th ? "กำไรขาดทุน" : "Total gain"}</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((h) => {
              const native = currency === h.currency;
              const gain = native ? h.unrealizedPnl : h.unrealizedPnlInValuationCurrency;
              return (
                <tr key={h.instrumentId}>
                  <td>
                    <Link prefetch={false} href={"/assets/" + encodeURIComponent(h.symbol)}>
                      <InstrumentLogo
                        symbol={h.symbol}
                        displayName={h.displayName}
                        instrumentType={h.instrumentType}
                        underlyingProviderSymbol={h.underlyingProviderSymbol}
                        providerSymbol={h.providerSymbol}
                      />
                      <span>
                        <b>{h.symbol}</b>
                        <small>{h.displayName}</small>
                      </span>
                    </Link>
                  </td>
                  <td>{money(h.lastPrice, h.lastPriceCurrency ?? h.currency)}</td>
                  <td className={tone(h.oneDayGainPercent)}>{signed(h.oneDayGainPercent)}</td>
                  <td>
                    <Spark prices={trends[h.instrumentId] ?? []} />
                  </td>
                  <td className="pt-private">{formatQuantity(h.quantity, { locale })}</td>
                  <td className="pt-private">
                    <b>{money(native ? h.marketValue : h.marketValueInValuationCurrency)}</b>
                  </td>
                  <td className={tone(gain)}>
                    <span className="pt-private">{money(gain)}</span>
                    <small>{signed(h.unrealizedPnlPercent)}</small>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="pt-empty">
          {th ? "พอร์ตนี้ยังไม่มีสินทรัพย์ที่ถืออยู่" : "No open positions in this portfolio"}
        </p>
      )}
    </section>
  );
}
