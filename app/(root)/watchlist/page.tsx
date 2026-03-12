import Link from "next/link";
import TradingViewWidget from "@/components/TradingViewWidget";
import WatchlistTableClient from "@/components/WatchlistTableClient";
import { getMyWatchlistWithMarketData } from "@/lib/actions/watchlist.actions";
import { getNews } from "@/lib/actions/finnhub.actions";
import {
  MARKET_DATA_WIDGET_CONFIG,
  TOP_STORIES_WIDGET_CONFIG,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

const WatchlistPage = async () => {
  const rows = await getMyWatchlistWithMarketData();
  const symbols = rows.map((row) => row.symbol);
  const news = await getNews(symbols.length ? symbols : undefined);
  const scriptUrl = "https://s3.tradingview.com/external-embedding/embed-widget-";

  return (
    <div className="space-y-6">
      <WatchlistTableClient rows={rows} />

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-gray-700 bg-gray-800 p-4">
          <h2 className="mb-3 text-xl font-semibold text-gray-100">Watchlist news</h2>
          {news.length === 0 ? (
            <p className="text-sm text-gray-500">No news available right now.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {news.slice(0, 6).map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-gray-700 bg-gray-900/40 p-3 transition hover:border-yellow-500"
                >
                  <p className="text-xs uppercase tracking-wider text-yellow-400">
                    {item.source}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm font-semibold text-gray-100">
                    {item.headline}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs text-gray-400">{item.summary}</p>
                </a>
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-gray-700 bg-gray-800 p-3">
            <TradingViewWidget
              title="Market Quotes"
              scriptUrl={`${scriptUrl}market-quotes.js`}
              config={MARKET_DATA_WIDGET_CONFIG}
              height={380}
            />
          </div>
          <div className="rounded-2xl border border-gray-700 bg-gray-800 p-3">
            <TradingViewWidget
              title="Top Stories"
              scriptUrl={`${scriptUrl}timeline.js`}
              config={TOP_STORIES_WIDGET_CONFIG}
              height={380}
            />
          </div>
        </aside>
      </section>

      {rows.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-gray-600 bg-gray-800 p-6 text-center">
          <p className="text-lg text-gray-200">Start building your watchlist</p>
          <p className="mt-2 text-sm text-gray-500">
            Add stocks from the dashboard search or open a stock detail page.
          </p>
          <Link href="/dashboard" className="yellow-btn mt-4 inline-flex px-4 py-2">
            Go to Dashboard
          </Link>
        </section>
      ) : null}
    </div>
  );
};

export default WatchlistPage;
