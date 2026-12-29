import { ALL_PORTFOLIOS_SELECTION_KEY } from "@/lib/portfolio/paths";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { getAdminSession } from "@/lib/auth/admin";
import { getPagePortfolioSelection } from "@/lib/portfolio/selection";
import { UiPreferencesProvider } from "@/lib/ui/preferences";
import { getServerUiLanguage } from "@/lib/ui/server";
import { getHtmlLanguage } from "@/lib/ui/translations";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PortfolioTrack",
  description:
    "A public read-only portfolio tracker with admin editing for focused personal investing.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Independent reads (two cookie reads + one cached DB read) — run concurrently.
  const [language, session, portfolioSelection] = await Promise.all([
    getServerUiLanguage(),
    getAdminSession(),
    getPagePortfolioSelection(),
  ]);
  const htmlLanguage = getHtmlLanguage(language);

  return (
    <html
      lang={htmlLanguage}
      data-language={htmlLanguage}
      data-theme="light"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem("portfoliotrack.theme");
                if (theme === "dark") {
                  document.documentElement.dataset.theme = "dark";
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body className={inter.variable}>
        <UiPreferencesProvider initialLanguage={language}>
          <AppShell
            isAdmin={session != null}
            portfolios={portfolioSelection?.portfolios ?? []}
            selectedPortfolioKey={
              portfolioSelection?.selectedPortfolio.key ?? ALL_PORTFOLIOS_SELECTION_KEY
            }
          >
            {children}
          </AppShell>
        </UiPreferencesProvider>
      </body>
    </html>
  );
}
