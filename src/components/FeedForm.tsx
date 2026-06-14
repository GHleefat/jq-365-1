import { useState } from "react";
import { Plus, Loader2 } from "lucide-react";
import { useFeedStore } from "@/store/feedStore";
import { cn } from "@/lib/utils";

async function fetchFeedFromApi(url: string) {
  const res = await fetch("/api/feed/fetch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || "抓取失败");
  }
  return data.data;
}

export default function FeedForm() {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const addFeed = useFeedStore((s) => s.addFeed);
  const feeds = useFeedStore((s) => s.feeds);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) return;

    try {
      new URL(trimmed);
    } catch {
      setError("请输入有效的URL，例如 https://example.com");
      return;
    }

    if (feeds.some((f) => f.siteUrl === trimmed)) {
      setError("该URL已添加过");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const result = await fetchFeedFromApi(trimmed);
      addFeed({
        siteName: result.siteName || new URL(trimmed).hostname,
        siteUrl: trimmed,
        description: result.description || "",
        articles: (result.articles || []).map(
          (a: {
            title: string;
            url: string;
            summary: string;
            date: string;
          }) => ({
            title: a.title,
            url: a.url,
            summary: a.summary,
            date: a.date,
            isRead: false,
            note: "",
          }),
        ),
        lastFetchedAt: new Date().toISOString(),
      });
      setUrl("");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "抓取失败，请检查URL是否正确";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError("");
            }}
            placeholder="输入博客URL，如 https://example.com/blog"
            className={cn(
              "w-full rounded-lg border bg-white px-4 py-2.5 text-sm shadow-sm transition-all",
              "placeholder:text-slate-400 focus:outline-none focus:ring-2",
              "dark:bg-slate-800 dark:text-slate-200",
              error
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500 dark:focus:ring-rose-900"
                : "border-slate-200 focus:border-amber-400 focus:ring-amber-100 dark:border-slate-600 dark:focus:border-amber-500 dark:focus:ring-amber-900",
            )}
            disabled={isLoading}
          />
        </div>
        <button
          type="submit"
          disabled={isLoading || !url.trim()}
          className={cn(
            "flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium shadow-sm transition-all",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "bg-amber-500 text-white hover:bg-amber-600 active:bg-amber-700",
            "dark:bg-amber-600 dark:hover:bg-amber-500",
          )}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {isLoading ? "抓取中..." : "添加"}
        </button>
      </div>
      {error && (
        <p className="mt-2 text-xs text-rose-500 dark:text-rose-400">{error}</p>
      )}
    </form>
  );
}
