"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import WatchlistButton from "@/components/WatchlistButton";
import { Button } from "@/components/ui/button";

type SortKey = "symbol" | "company" | "price" | "change";

type Props = {
  rows: StockWithData[];
};

const PAGE_SIZE = 8;

const parseNumber = (value: string | undefined) => {
  if (!value) return Number.NaN;
  const stripped = value.replace(/[^0-9.-]/g, "");
  const parsed = Number(stripped);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

const WatchlistTableClient = ({ rows }: Props) => {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("change");
  const [ascending, setAscending] = useState(false);
  const [page, setPage] = useState(1);

  const filteredAndSorted = useMemo(() => {
    const lowered = query.trim().toLowerCase();
    const filtered = rows.filter((row) => {
      if (!lowered) return true;
      return (
        row.symbol.toLowerCase().includes(lowered) ||
        row.company.toLowerCase().includes(lowered)
      );
    });

    const sorted = [...filtered].sort((a, b) => {
      if (sortKey === "symbol") {
        return a.symbol.localeCompare(b.symbol);
      }
      if (sortKey === "company") {
        return a.company.localeCompare(b.company);
      }
      if (sortKey === "price") {
        const av = parseNumber(a.priceFormatted);
        const bv = parseNumber(b.priceFormatted);
        return av - bv;
      }

      const av = parseNumber(a.changeFormatted);
      const bv = parseNumber(b.changeFormatted);
      return av - bv;
    });

    return ascending ? sorted : sorted.reverse();
  }, [rows, query, sortKey, ascending]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);

  const pageRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredAndSorted.slice(start, start + PAGE_SIZE);
  }, [filteredAndSorted, currentPage]);

  return (
    <section className="rounded-2xl border border-gray-700 bg-gray-800 p-4 sm:p-6">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-semibold text-gray-100">Your Watchlist</h1>
        <p className="text-sm text-gray-500">{filteredAndSorted.length} results</p>
      </div>

      <div className="mb-4 grid gap-3 md:grid-cols-4">
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search symbol or company"
          className="form-input md:col-span-2"
        />

        <select
          value={sortKey}
          onChange={(e) => {
            setSortKey(e.target.value as SortKey);
            setPage(1);
          }}
          className="form-input"
        >
          <option value="change">Sort: Change</option>
          <option value="price">Sort: Price</option>
          <option value="symbol">Sort: Symbol</option>
          <option value="company">Sort: Company</option>
        </select>

        <Button
          variant="outline"
          onClick={() => setAscending((v) => !v)}
          className="h-12 border-gray-600 bg-gray-700 text-gray-100 hover:text-yellow-500"
        >
          {ascending ? "Ascending" : "Descending"}
        </Button>
      </div>

      {pageRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-600 p-8 text-center text-gray-500">
          No matching stocks found.
        </div>
      ) : (
        <div className="space-y-3">
          {pageRows.map((stock) => (
            <article
              key={stock.symbol}
              className="grid gap-3 rounded-xl border border-gray-700 bg-gray-900/40 p-4 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-3">
                <Link
                  href={`/stocks/${stock.symbol}`}
                  className="text-base font-semibold text-gray-100 hover:text-yellow-500"
                >
                  {stock.symbol}
                </Link>
                <p className="line-clamp-1 text-xs text-gray-500">{stock.company}</p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-gray-500">Price</p>
                <p className="text-sm font-medium text-gray-200">{stock.priceFormatted}</p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-gray-500">Change</p>
                <p
                  className={`text-sm font-medium ${
                    (stock.changePercent || 0) >= 0 ? "text-green-500" : "text-red-500"
                  }`}
                >
                  {stock.changeFormatted}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-gray-500">Market Cap</p>
                <p className="text-sm font-medium text-gray-200">{stock.marketCap}</p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs text-gray-500">P/E</p>
                <p className="text-sm font-medium text-gray-200">{stock.peRatio}</p>
              </div>

              <div className="sm:col-span-1 sm:justify-self-end">
                <WatchlistButton
                  symbol={stock.symbol}
                  company={stock.company}
                  isInWatchlist
                  type="icon"
                />
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <Button
          variant="outline"
          disabled={currentPage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="border-gray-600 bg-gray-700 text-gray-200 hover:text-yellow-500"
        >
          Previous
        </Button>
        <p className="text-sm text-gray-500">
          Page {currentPage} of {totalPages}
        </p>
        <Button
          variant="outline"
          disabled={currentPage >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="border-gray-600 bg-gray-700 text-gray-200 hover:text-yellow-500"
        >
          Next
        </Button>
      </div>
    </section>
  );
};

export default WatchlistTableClient;
