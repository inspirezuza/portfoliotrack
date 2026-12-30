"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useTransition, type ReactNode } from "react";
import { PendingBanner } from "@/components/loading-indicator";
import { PendingSubmitButton } from "@/components/pending-submit-button";
import { PortfolioSwitcher } from "@/components/portfolio-switcher";
import {
  getPortfolioDashboardPath,
  getPortfolioHoldingsPath,
  getPortfolioKeyFromPathname,
  getPortfolioTransactionsPath,
} from "@/lib/portfolio/paths";
import { getUiCopy } from "@/lib/ui/copy";
import { useUiPreferences } from "@/lib/ui/preferences";
import type { PortfolioListItem } from "@/server/portfolios";

const paths = {
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  holdings: "M11 3a9 9 0 1 0 10 10H11z M15 2v7h7a8.5 8.5 0 0 0-7-7Z",
  transactions: "M3 7h17l-4-4 M21 17H4l4 4",
  portfolios: "M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6l3 4 M2 7h3",
  wallet:
    "M19 8V5a2 2 0 0 0-2-2L5 5a3 3 0 0 0-2 3v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a1 1 0 0 0-1-1H3 M21 12h-5v4h5",
  plus: "M12 5v14M5 12h14",
  refresh: "M3 12a9 9 0 1 0 3-7L3 8m0-6v6h6",
  moon: "M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M18 6l1-1M5 19l1-1",
  globe: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18",
  eye: "M3 12Q12-3 22 12 12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  hidden: "M2 3l20 18M9 5q7-2 13 7l-2 3M5 8l-3 4q7 10 15 5",
  down: "m6 9 6 6 6-6",
  arrow: "M4 12h16l-6-6m6 6-6 6",
  account: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21a8 8 0 0 1 16 0",
};
export function Glyph({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
type Accounts = { portfolios: PortfolioListItem[]; selectedPortfolioKey: string };
const PortfolioContext = createContext<Accounts | null>(null);
export function PortfolioChoice() {
  const accounts = useContext(PortfolioContext);
  const { language } = useUiPreferences();
  const copy = getUiCopy(language).shell;
  if (!accounts?.portfolios.length) return null;
  return (
    <div className="pt-choice">
      <Glyph name="wallet" size={16} />
      <PortfolioSwitcher
        aggregateLabel={copy.allPortfolios}
        canManage={false}
        label={copy.portfolioLabel}
        manageLabel={copy.managePortfolios}
        portfolios={accounts.portfolios}
        selectedPortfolioKey={accounts.selectedPortfolioKey}
        switchingLabel={copy.switchingPortfolio}
      />
      <Glyph name="down" size={15} />
    </div>
  );
}
export function AppShell({
  children,
  isAdmin,
  portfolios,
  selectedPortfolioKey,
}: Accounts & { children: ReactNode; isAdmin: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { language, theme, setLanguage, setTheme } = useUiPreferences();
  const [changing, transition] = useTransition();
  const copy = getUiCopy(language).shell;
  const th = language === "TH";
  const key = getPortfolioKeyFromPathname(pathname) ?? selectedPortfolioKey;
  const home = getPortfolioDashboardPath(key);
  const links = [
    ["overview", th ? "ภาพรวม" : "Overview", home],
    ["holdings", th ? "สินทรัพย์" : "Holdings", getPortfolioHoldingsPath(key)],
    ["transactions", th ? "ธุรกรรม" : "Transactions", getPortfolioTransactionsPath(key)],
    ["portfolios", th ? "จัดการพอร์ต" : "Portfolios", "/portfolios"],
  ] as const;
  const nextTheme = theme === "light" ? "dark" : "light";
  return (
    <PortfolioContext.Provider value={{ portfolios, selectedPortfolioKey }}>
      <div className="pt-app">
        <header className="pt-header">
          <div className="pt-wrap">
            <Link href={home} prefetch={false} className="pt-brand" aria-label={copy.homeLabel}>
              <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
                <path fill="#ff9f65" d="M0 29 6 15h8L8 29z" />
                <path fill="#ff7638" d="m10 29 9-21h8l-9 21z" />
                <path fill="#fa501c" d="M20 29 31 3h5l-8 26z" />
              </svg>
              PortfolioTrack
            </Link>
            <nav aria-label={copy.primaryNavigation}>
              {links.map(([name, label, href]) => {
                const active =
                  href === pathname ||
                  (name === "overview" && pathname === "/") ||
                  (name === "holdings" && pathname.startsWith("/assets/"));
                return (
                  <Link
                    prefetch={false}
                    key={name}
                    href={href}
                    aria-current={active ? "page" : undefined}
                  >
                    <Glyph name={name} />
                    {label}
                  </Link>
                );
              })}
            </nav>
            <div className="pt-tools">
              <button
                type="button"
                aria-label={th ? "เปลี่ยนเป็นภาษาอังกฤษ" : "Switch to Thai"}
                disabled={changing}
                onClick={() => {
                  setLanguage(th ? "EN" : "TH");
                  transition(() => router.refresh());
                }}
              >
                <Glyph name="globe" size={17} />
                {language}
              </button>
              <button
                type="button"
                aria-label={copy.theme[nextTheme]}
                onClick={() => setTheme(nextTheme)}
              >
                <Glyph name={theme === "dark" ? "sun" : "moon"} size={20} />
              </button>
              <span className="pt-divider" />
              {isAdmin ? (
                <form action="/api/auth/logout" method="post">
                  <PendingSubmitButton className="pt-logout" pendingLabel={copy.signingOut}>
                    {th ? "ออกจากระบบ" : "Logout"}
                  </PendingSubmitButton>
                </form>
              ) : (
                <Link
                  prefetch={false}
                  href="/login"
                  className="pt-avatar"
                  aria-label={th ? "บัญชีผู้ดูแล" : "Admin account"}
                  title={th ? "บัญชีผู้ดูแล" : "Admin account"}
                >
                  <Glyph name="account" size={17} />
                </Link>
              )}
            </div>
          </div>
        </header>
        {changing ? <PendingBanner label={copy.changingLanguage} /> : null}
        <main className="pt-main pt-wrap">{children}</main>
      </div>
    </PortfolioContext.Provider>
  );
}
