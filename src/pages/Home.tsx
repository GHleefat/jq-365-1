import { useState } from "react";
import {
  RefreshCw,
  Loader2,
  Rss,
  Moon,
  Sun,
  Filter,
  BookOpen,
} from "lucide-react";
import { useFeedStore } from "@/store/feedStore";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import FeedForm from "@/components/FeedForm";
import FeedCard from "@/components/FeedCard";

type FilterMode = "all" | "unread" | "noted";

export default function Home() {
  const { isDark, toggleTheme } = useTheme();
  const feeds = useFeedStore((s) => s.feeds);
  const refreshAllFeeds = useFeedStore((s) => s.refreshAllFeeds);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [isRefreshingAll, setIsRefreshingAll] = useState(false);

  const anyLoading = feeds.some((f) => f.isLoading);

  const totalUnread = feeds.reduce(
    (acc, f) => acc + f.articles.filter((a) => !a.isRead).length,
    0,
  );
  const totalNoted = feeds.reduce(
    (acc, f) => acc + f.articles.filter((a) => a.note).length,
    0,
  );

  const filteredFeeds = feeds
    .map((feed) => {
      if (filter === "unread") {
        return {
          ...feed,
          articles: feed.articles.filter((a) => !a.isRead),
        };
      }
      if (filter === "noted") {
        return {
          ...feed,
          articles: feed.articles.filter((a) => a.note),
        };
      }
      return feed;
    })
    .filter((feed) => feed.articles.length > 0 || filter === "all");

  const handleRefreshAll = async () => {
    setIsRefreshingAll(true);
    await refreshAllFeeds();
    setIsRefreshingAll(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/40">
              <Rss className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-800 dark:text-slate-100">
                FeedLens
              </h1>
              <p className="text-[10px] leading-tight text-slate-400 dark:text-slate-500">
                无RSS博客内容提取器
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefreshAll}
              disabled={isRefreshingAll || feeds.length === 0}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                "disabled:cursor-not-allowed disabled:opacity-40",
                "bg-slate-100 text-slate-600 hover:bg-slate-200",
                "dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600",
              )}
            >
              {isRefreshingAll || anyLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              全部刷新
            </button>
            <button
              onClick={toggleTheme}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700"
            >
              {isDark ? (
                <Sun className="h-4.5 w-4.5" />
              ) : (
                <Moon className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6">
        <section className="mb-6">
          <FeedForm />
        </section>

        {feeds.length > 0 && (
          <section className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
              {[
                {
                  key: "all" as FilterMode,
                  label: "全部",
                  count: feeds.length,
                },
                {
                  key: "unread" as FilterMode,
                  label: "未读",
                  count: totalUnread,
                },
                {
                  key: "noted" as FilterMode,
                  label: "已备注",
                  count: totalNoted,
                },
              ].map((item) => (
                <button
                  key={item.key}
                  onClick={() => setFilter(item.key)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    filter === item.key
                      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400"
                      : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-700",
                  )}
                >
                  {item.label}
                  {item.count > 0 && (
                    <span className="ml-1 opacity-60">{item.count}</span>
                  )}
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-400 dark:text-slate-500">
              共 {feeds.length} 个订阅源
            </div>
          </section>
        )}

        <section className="space-y-4">
          {filteredFeeds.map((feed) => (
            <FeedCard key={feed.id} feed={feed} />
          ))}

          {feeds.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-900/20">
                <BookOpen className="h-8 w-8 text-amber-400 dark:text-amber-500" />
              </div>
              <h2 className="mb-1 text-base font-semibold text-slate-700 dark:text-slate-300">
                开始订阅你喜欢的博客
              </h2>
              <p className="max-w-xs text-xs text-slate-400 dark:text-slate-500">
                在上方输入博客URL，自动提取最新文章标题和摘要，无需RSS支持
              </p>
            </div>
          )}

          {feeds.length > 0 &&
            filteredFeeds.length === 0 &&
            filter !== "all" && (
              <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                {filter === "unread" ? "没有未读文章" : "没有备注文章"}
              </div>
            )}
        </section>
      </main>
    </div>
  );
}
