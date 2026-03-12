"use server";

import { connectToDatabase } from "@/database/mongoose";
import { Watchlist } from "@/database/models/watchlist.model";
import { auth } from "@/lib/better-auth/auth";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { fetchJSON } from "@/lib/actions/finnhub.actions";
import {
  formatChangePercent,
  formatMarketCapValue,
  formatPrice,
} from "@/lib/utils";

const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";

type SessionUser = {
  userId: string;
  email: string;
  name: string;
};

const findUserIdByEmail = async (email: string): Promise<string | null> => {
  const mongoose = await connectToDatabase();
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB connection not found");

  const user = await db
    .collection("user")
    .findOne<{ _id?: unknown; id?: string }>({ email });

  if (!user) return null;

  return (user.id as string) || String(user._id || "") || null;
};

const getSessionUser = async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  const email = session?.user?.email;
  if (!email) return null;

  const userId = await findUserIdByEmail(email);
  if (!userId) return null;

  return {
    userId,
    email,
    name: session?.user?.name || "Investor",
  };
};

export async function getWatchlistSymbolsByEmail(
  email: string,
): Promise<string[]> {
  if (!email) return [];

  try {
    const userId = await findUserIdByEmail(email);
    if (!userId) return [];

    const items = await Watchlist.find({ userId }, { symbol: 1 }).lean();
    return items.map((i) => String(i.symbol));
  } catch (err) {
    console.error("getWatchlistSymbolsByEmail error:", err);
    return [];
  }
}

export async function getMyWatchlistItems(): Promise<
  Array<{ symbol: string; company: string; addedAt: Date }>
> {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) return [];

    const items = await Watchlist.find(
      { userId: sessionUser.userId },
      { symbol: 1, company: 1, addedAt: 1 },
    )
      .sort({ addedAt: -1 })
      .lean();

    return items.map((item) => ({
      symbol: String(item.symbol),
      company: String(item.company),
      addedAt: item.addedAt,
    }));
  } catch (err) {
    console.error("getMyWatchlistItems error:", err);
    return [];
  }
}

export async function getMyWatchlistWithMarketData(): Promise<StockWithData[]> {
  const items = await getMyWatchlistItems();
  if (items.length === 0) return [];

  const token =
    process.env.FINNHUB_API_KEY ?? process.env.NEXT_PUBLIC_FINNHUB_API_KEY;

  if (!token) {
    return items.map((item) => ({
      userId: "",
      symbol: item.symbol,
      company: item.company,
      addedAt: item.addedAt,
      priceFormatted: "N/A",
      changeFormatted: "N/A",
      marketCap: "N/A",
      peRatio: "N/A",
    }));
  }

  const rows = await Promise.all(
    items.map(async (item) => {
      try {
        const quoteUrl = `${FINNHUB_BASE_URL}/quote?symbol=${encodeURIComponent(item.symbol)}&token=${token}`;
        const profileUrl = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(item.symbol)}&token=${token}`;

        const [quote, profile] = await Promise.all([
          fetchJSON<QuoteData>(quoteUrl, 120),
          fetchJSON<any>(profileUrl, 3600),
        ]);

        const currentPrice = quote?.c;
        const changePercent = quote?.dp;
        const marketCapMillions = profile?.marketCapitalization;
        const peRatioRaw = profile?.peBasicExclExtraTTM;

        return {
          userId: "",
          symbol: item.symbol,
          company: item.company,
          addedAt: item.addedAt,
          currentPrice,
          changePercent,
          priceFormatted: currentPrice ? formatPrice(currentPrice) : "N/A",
          changeFormatted:
            typeof changePercent === "number"
              ? formatChangePercent(changePercent)
              : "N/A",
          marketCap:
            typeof marketCapMillions === "number"
              ? formatMarketCapValue(marketCapMillions * 1_000_000)
              : "N/A",
          peRatio:
            typeof peRatioRaw === "number" && Number.isFinite(peRatioRaw)
              ? peRatioRaw.toFixed(2)
              : "N/A",
        } satisfies StockWithData;
      } catch (err) {
        console.error("getMyWatchlistWithMarketData row error:", item.symbol, err);
        return {
          userId: "",
          symbol: item.symbol,
          company: item.company,
          addedAt: item.addedAt,
          priceFormatted: "N/A",
          changeFormatted: "N/A",
          marketCap: "N/A",
          peRatio: "N/A",
        } satisfies StockWithData;
      }
    }),
  );

  return rows;
}

export async function addToWatchlist(input: {
  symbol: string;
  company: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) return { success: false, error: "Please sign in first" };

    const symbol = input.symbol.trim().toUpperCase();
    const company = input.company.trim() || symbol;
    if (!symbol) return { success: false, error: "Invalid stock symbol" };

    await Watchlist.updateOne(
      { userId: sessionUser.userId, symbol },
      { $setOnInsert: { company, addedAt: new Date() } },
      { upsert: true },
    );

    revalidatePath("/dashboard");
    revalidatePath(`/stocks/${symbol}`);
    return { success: true };
  } catch (err) {
    console.error("addToWatchlist error:", err);
    return { success: false, error: "Failed to add stock to watchlist" };
  }
}

export async function removeFromWatchlist(
  symbol: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) return { success: false, error: "Please sign in first" };

    const cleanSymbol = symbol.trim().toUpperCase();
    if (!cleanSymbol) return { success: false, error: "Invalid stock symbol" };

    await Watchlist.deleteOne({ userId: sessionUser.userId, symbol: cleanSymbol });

    revalidatePath("/dashboard");
    revalidatePath(`/stocks/${cleanSymbol}`);
    return { success: true };
  } catch (err) {
    console.error("removeFromWatchlist error:", err);
    return { success: false, error: "Failed to remove stock from watchlist" };
  }
}

export async function isSymbolInMyWatchlist(symbol: string): Promise<boolean> {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) return false;

    const cleanSymbol = symbol.trim().toUpperCase();
    if (!cleanSymbol) return false;

    const existing = await Watchlist.findOne(
      { userId: sessionUser.userId, symbol: cleanSymbol },
      { _id: 1 },
    ).lean();

    return Boolean(existing);
  } catch (err) {
    console.error("isSymbolInMyWatchlist error:", err);
    return false;
  }
}
