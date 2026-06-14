import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Article {
  title: string;
  url: string;
  summary: string;
  date: string;
  isRead: boolean;
  note: string;
}

export interface Feed {
  id: string;
  siteName: string;
  siteUrl: string;
  description: string;
  articles: Article[];
  lastFetchedAt: string;
  isLoading: boolean;
  error: string;
}

interface FeedState {
  feeds: Feed[];
  addFeed: (feed: Omit<Feed, "id" | "isLoading" | "error">) => Feed;
  removeFeed: (id: string) => void;
  refreshFeed: (id: string) => Promise<void>;
  refreshAllFeeds: () => Promise<void>;
  markArticleRead: (feedId: string, articleUrl: string) => void;
  markAllRead: (feedId: string) => void;
  setArticleNote: (feedId: string, articleUrl: string, note: string) => void;
  setFeedLoading: (id: string, loading: boolean) => void;
  setFeedError: (id: string, error: string) => void;
  reorderFeeds: (fromIndex: number, toIndex: number) => void;
}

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

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

function mergeArticles(existing: Article[], incoming: Article[]): Article[] {
  const map = new Map<string, Article>();
  for (const a of existing) {
    if (a.url) map.set(a.url, a);
  }
  const result: Article[] = [];
  for (const a of incoming) {
    const existingArticle = map.get(a.url);
    if (existingArticle) {
      result.push({
        ...a,
        isRead: existingArticle.isRead,
        note: existingArticle.note,
      });
      map.delete(a.url);
    } else {
      result.push(a);
    }
  }
  for (const a of map.values()) {
    result.push(a);
  }
  return result;
}

export const useFeedStore = create<FeedState>()(
  persist(
    (set, get) => ({
      feeds: [],

      addFeed: (feedData) => {
        const id = generateId();
        const feed: Feed = {
          ...feedData,
          id,
          isLoading: false,
          error: "",
        };
        set((state) => ({ feeds: [feed, ...state.feeds] }));
        return feed;
      },

      removeFeed: (id) => {
        set((state) => ({ feeds: state.feeds.filter((f) => f.id !== id) }));
      },

      refreshFeed: async (id) => {
        const feed = get().feeds.find((f) => f.id === id);
        if (!feed) return;

        set((state) => ({
          feeds: state.feeds.map((f) =>
            f.id === id ? { ...f, isLoading: true, error: "" } : f,
          ),
        }));

        try {
          const result = await fetchFeedFromApi(feed.siteUrl);
          const newArticles: Article[] = (result.articles || []).map(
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
          );

          set((state) => ({
            feeds: state.feeds.map((f) =>
              f.id === id
                ? {
                    ...f,
                    siteName: result.siteName || f.siteName,
                    description: result.description || f.description,
                    articles: mergeArticles(f.articles, newArticles),
                    lastFetchedAt: new Date().toISOString(),
                    isLoading: false,
                    error: "",
                  }
                : f,
            ),
          }));
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : "刷新失败";
          set((state) => ({
            feeds: state.feeds.map((f) =>
              f.id === id ? { ...f, isLoading: false, error: message } : f,
            ),
          }));
        }
      },

      refreshAllFeeds: async () => {
        const { feeds, refreshFeed } = get();
        await Promise.allSettled(feeds.map((f) => refreshFeed(f.id)));
      },

      markArticleRead: (feedId, articleUrl) => {
        set((state) => ({
          feeds: state.feeds.map((f) =>
            f.id === feedId
              ? {
                  ...f,
                  articles: f.articles.map((a) =>
                    a.url === articleUrl ? { ...a, isRead: true } : a,
                  ),
                }
              : f,
          ),
        }));
      },

      markAllRead: (feedId) => {
        set((state) => ({
          feeds: state.feeds.map((f) =>
            f.id === feedId
              ? {
                  ...f,
                  articles: f.articles.map((a) => ({ ...a, isRead: true })),
                }
              : f,
          ),
        }));
      },

      setArticleNote: (feedId, articleUrl, note) => {
        set((state) => ({
          feeds: state.feeds.map((f) =>
            f.id === feedId
              ? {
                  ...f,
                  articles: f.articles.map((a) =>
                    a.url === articleUrl ? { ...a, note } : a,
                  ),
                }
              : f,
          ),
        }));
      },

      setFeedLoading: (id, loading) => {
        set((state) => ({
          feeds: state.feeds.map((f) =>
            f.id === id ? { ...f, isLoading: loading } : f,
          ),
        }));
      },

      setFeedError: (id, error) => {
        set((state) => ({
          feeds: state.feeds.map((f) => (f.id === id ? { ...f, error } : f)),
        }));
      },

      reorderFeeds: (fromIndex, toIndex) => {
        set((state) => {
          const feeds = [...state.feeds];
          const [moved] = feeds.splice(fromIndex, 1);
          feeds.splice(toIndex, 0, moved);
          return { feeds };
        });
      },
    }),
    {
      name: "feed-extractor-storage",
      partialize: (state) => ({
        feeds: state.feeds.map((f) => ({
          ...f,
          isLoading: false,
          error: "",
        })),
      }),
    },
  ),
);
