import Link from "next/link";
import { auth } from "@/lib/better-auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import TradingViewWidget from "@/components/TradingViewWidget";
import {
  HEATMAP_WIDGET_CONFIG,
  MARKET_OVERVIEW_WIDGET_CONFIG,
} from "@/lib/constants";

const LandingPage = async () => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session?.user) redirect("/dashboard");

  const scriptUrl = "https://s3.tradingview.com/external-embedding/embed-widget-";

  return (
    <main className="min-h-screen text-gray-300">
      <section className="border-b border-gray-700/70 bg-gray-800/80 backdrop-blur-sm">
        <div className="container flex h-20 items-center justify-between">
          <Link href="/" className="text-xl font-bold tracking-tight text-gray-100">
            MyStockTracker
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/sign-in"
              className="rounded-md border border-gray-600 px-3 py-2 text-sm font-medium text-gray-200 transition hover:border-yellow-500 hover:text-yellow-500 sm:px-4"
            >
              Login
            </Link>
            <Link href="/sign-up" className="yellow-btn px-3 py-2 text-sm sm:px-4">
              Register
            </Link>
          </nav>
        </div>
      </section>

      <section className="relative overflow-hidden border-b border-gray-700/70 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <div className="container grid gap-10 py-16 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <p className="inline-flex rounded-full border border-yellow-500/40 bg-yellow-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-yellow-400">
              Your personal investing copilot
            </p>
            <h1 className="text-3xl font-semibold leading-tight text-gray-100 sm:text-4xl lg:text-6xl">
              Track smarter.
              <br />
              Invest with confidence.
            </h1>
            <p className="max-w-xl text-base text-gray-400 lg:text-lg">
              Discover opportunities, monitor your watchlist, and get market context
              in one personalized dashboard.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/sign-in" className="rounded-md border border-gray-600 px-5 py-3 font-medium hover:border-yellow-500 hover:text-yellow-500">
                Login
              </Link>
              <Link href="/sign-up" className="yellow-btn px-5 py-3">
                Register
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-700 bg-gray-800/80 p-3">
            <TradingViewWidget
              title="Market Overview"
              scriptUrl={`${scriptUrl}market-overview.js`}
              config={MARKET_OVERVIEW_WIDGET_CONFIG}
              className="custom-chart"
              height={420}
            />
          </div>
        </div>
      </section>

      <section className="container py-12">
        <h2 className="mb-6 text-2xl font-semibold text-gray-100">
          Live market map
        </h2>
        <div className="rounded-2xl border border-gray-700 bg-gray-800 p-3">
          <TradingViewWidget
            title="Stock Heatmap"
            scriptUrl={`${scriptUrl}stock-heatmap.js`}
            config={HEATMAP_WIDGET_CONFIG}
            height={520}
          />
        </div>
      </section>
    </main>
  );
};

export default LandingPage;
