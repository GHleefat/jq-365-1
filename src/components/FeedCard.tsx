import { useState } from "react";
import {
  RefreshCw,
  Trash2,
  CheckCheck,
  Globe,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useFeedStore } from "@/store/feedStore";
import ArticleItem from "./ArticleItem";
import type { Feed } from "@/store/feedStore";

interface FeedCardProps {
  feed: Feed;
}

export default function FeedCard({ feed }: FeedCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const refreshFeed = useFeedStore((s) => s.refreshFeed);
  const removeFeed = useFeedStore((s) => s.removeFeed);
  const markArticleRead = useFeedStore((s) => s.markArticleRead);
  const markAllRead = useFeedStore((s) => s.markAllRead);
  const setArticleNote = useFeedStore((s) => s.setArticleNote);

  const unreadCount = feed.articles.filter((a) => !a.isRead).length;
  const totalArticles = feed.articles.length;

  const formatLastFetched = (iso: string) => {
    if (!iso) return "从未刷新";
    try {
      return new Date(iso).toLocaleString("zh-CN", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-700">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex-shrink-0 text-slate-400 transition-colors hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 flex-shrink-0 text-amber-500 dark:text-amber-400" />
            <h3 className="truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
              {feed.siteName}
            </h3>
            {unreadCount > 0 && (
              <span className="flex-shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                {unreadCount} 未读
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
            <a
              href={feed.siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate hover:text-amber-500 dark:hover:text-amber-400"
            >
              {feed.siteUrl}
            </a>
            <span>·</span>
            <span>{formatLastFetched(feed.lastFetchedAt)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => markAllRead(feed.id)}
            disabled={unreadCount === 0}
            title="全部标为已读"
            className={cn(
              "rounded-md p-1.5 transition-colors",
              "disabled:cursor-not-allowed disabled:opacity-30",
              "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600",
              "dark:text-slate-500 dark:hover:bg-emerald-900/30 dark:hover:text-emerald-400",
            )}
          >
            <CheckCheck className="h-4 w-4" />
          </button>
          <button
            onClick={() => refreshFeed(feed.id)}
            disabled={feed.isLoading}
            title="刷新"
            className={cn(
              "rounded-md p-1.5 transition-colors",
              "disabled:cursor-not-allowed",
              "text-slate-400 hover:bg-amber-50 hover:text-amber-600",
              "dark:text-slate-500 dark:hover:bg-amber-900/30 dark:hover:text-amber-400",
            )}
          >
            {feed.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={() => removeFeed(feed.id)}
            title="删除订阅"
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 dark:text-slate-500 dark:hover:bg-rose-900/30 dark:hover:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {feed.error && (
        <div className="flex items-center gap-2 border-b border-rose-100 bg-rose-50 px-4 py-2 dark:border-rose-900/30 dark:bg-rose-900/20">
          <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-rose-500" />
          <span className="text-xs text-rose-600 dark:text-rose-400">
            {feed.error}
          </span>
        </div>
      )}

      {!collapsed && (
        <div className="divide-y divide-slate-50 p-3 dark:divide-slate-700/50">
          {totalArticles === 0 ? (
            <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
              未找到文章，请尝试刷新
            </p>
          ) : (
            <div className="space-y-2">
              {feed.articles.slice(0, 10).map((article, idx) => (
                <ArticleItem
                  key={article.url || idx}
                  article={article}
                  onMarkRead={() => markArticleRead(feed.id, article.url)}
                  onNoteChange={(note) =>
                    setArticleNote(feed.id, article.url, note)
                  }
                />
              ))}
              {totalArticles > 10 && (
                <p className="py-2 text-center text-xs text-slate-400 dark:text-slate-500">
                  还有 {totalArticles - 10} 篇文章...
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
