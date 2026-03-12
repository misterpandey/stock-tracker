import Link from "next/link";
import { auth } from "@/lib/better-auth/auth";
import { headers } from "next/headers";
import { getNews, searchStocks } from "@/lib/actions/finnhub.actions";
import {
  getMyWatchlistItems,
  getMyWatchlistWithMarketData,
} from "@/lib/actions/watchlist.actions";
import { getChangeColorClass, getFormattedTodayDate } from "@/lib/utils";
import SearchCommand from "@/components/SearchCommand";
import WatchlistButton from "@/components/WatchlistButton";

const DashboardPage = async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  const userName = session?.user?.name || "Investor";

  const [initialStocks, watchlist, watchlistItems] = await Promise.all([
    searchStocks(),
    getMyWatchlistWithMarketData(),
    getMyWatchlistItems(),
  ]);

  const watchlistSymbols = watchlistItems.map((item) => item.symbol);
  const personalizedNews = await getNews(watchlistSymbols.length ? watchlistSymbols : undefined);

  const gainers = watchlist.filter((item) => (item.changePercent || 0) > 0).length;
  const avgChange =
    watchlist.length > 0
      ? watchlist.reduce((sum, item) => sum + (item.changePercent || 0), 0) /
        watchlist.length
      : 0;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-gray-700 bg-gradient-to-r from-gray-800 via-gray-800 to-gray-900 p-6 lg:p-8">
        <p className="mb-2 text-xs uppercase tracking-[0.2em] text-yellow-400">
          Personal dashboard
        </p>
        <h1 className="text-3xl font-semibold text-gray-100 lg:text-4xl">
          Welcome back, {userName}
        </h1>
        <p className="mt-3 max-w-3xl text-gray-400">
          Here is your market snapshot for {getFormattedTodayDate()}. Track your
          watchlist, follow headlines, and jump into any stock in seconds.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <SearchCommand label="Find stocks" initialStocks={initialStocks} />
          <Link
            href="/stocks/AAPL"
            className="rounded-md border border-gray-600 px-4 py-2 text-sm font-medium text-gray-200 transition hover:border-yellow-500 hover:text-yellow-500"
          >
            Open sample stock page
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-xl border border-gray-700 bg-gray-800 p-4">
          <p className="text-sm text-gray-500">Tracked stocks</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">{watchlist.length}</p>
        </article>
        <article className="rounded-xl border border-gray-700 bg-gray-800 p-4">
          <p className="text-sm text-gray-500">Gainers today</p>
          <p className="mt-2 text-3xl font-semibold text-green-500">{gainers}</p>
        </article>
        <article className="rounded-xl border border-gray-700 bg-gray-800 p-4">
          <p className="text-sm text-gray-500">Average move</p>
          <p
            className={`mt-2 text-3xl font-semibold ${
              avgChange >= 0 ? "text-green-500" : "text-red-500"
            }`}
          >
            {avgChange >= 0 ? "+" : ""}
            {avgChange.toFixed(2)}%
          </p>
        </article>
        <article className="rounded-xl border border-gray-700 bg-gray-800 p-4">
          <p className="text-sm text-gray-500">Fresh stories</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">
            {personalizedNews.length}
          </p>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 rounded-2xl border border-gray-700 bg-gray-800 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-100">Your watchlist</h2>
            <span className="text-sm text-gray-500">{watchlist.length} symbols</span>
          </div>

          {watchlist.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-600 p-6 text-center">
              <p className="text-lg font-medium text-gray-300">Your watchlist is empty</p>
              <p className="mt-2 text-sm text-gray-500">
                Use the stock search to add companies and build your personalized dashboard.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {watchlist.map((stock) => (
                <article
                  key={stock.symbol}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-700 bg-gray-900/40 p-4"
                >
                  <div>
                    <Link
                      href={`/stocks/${stock.symbol}`}
                      className="text-base font-semibold text-gray-100 hover:text-yellow-500"
                    >
                      {stock.company}
                    </Link>
                    <p className="text-sm text-gray-500">{stock.symbol}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-gray-500">Price</p>
                    <p className="text-base font-semibold text-gray-100">
                      {stock.priceFormatted || "N/A"}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-gray-500">Change</p>
                    <p
                      className={`text-base font-semibold ${getChangeColorClass(
                        stock.changePercent,
                      )}`}
                    >
                      {stock.changeFormatted || "N/A"}
                    </p>
                  </div>

                  <WatchlistButton
                    symbol={stock.symbol}
                    company={stock.company}
                    isInWatchlist
                    type="icon"
                  />
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-gray-700 bg-gray-800 p-5">
          <h2 className="mb-4 text-xl font-semibold text-gray-100">Trending ideas</h2>
          <div className="space-y-3">
            {initialStocks.slice(0, 6).map((stock) => (
              <Link
                key={stock.symbol}
                href={`/stocks/${stock.symbol}`}
                className="block rounded-lg border border-gray-700 px-3 py-2 transition hover:border-yellow-500"
              >
                <p className="text-sm font-semibold text-gray-100">{stock.symbol}</p>
                <p className="text-xs text-gray-500 line-clamp-1">{stock.name}</p>
              </Link>
            ))}
          </div>
        </aside>
      </section>

      <section className="rounded-2xl border border-gray-700 bg-gray-800 p-5">
        <h2 className="mb-4 text-xl font-semibold text-gray-100">News for your watchlist</h2>

        {personalizedNews.length === 0 ? (
          <p className="text-sm text-gray-500">No news available right now.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {personalizedNews.map((news) => (
              <a
                key={news.id}
                href={news.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-gray-700 bg-gray-900/40 p-4 transition hover:border-yellow-500"
              >
                <p className="mb-2 text-xs uppercase tracking-wider text-yellow-400">
                  {news.source}
                </p>
                <h3 className="line-clamp-2 text-base font-semibold text-gray-100">
                  {news.headline}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm text-gray-400">{news.summary}</p>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default DashboardPage;
