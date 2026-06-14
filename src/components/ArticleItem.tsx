import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Check,
  StickyNote,
  ExternalLink,
  Clock,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Article } from "@/store/feedStore";

interface ArticleItemProps {
  article: Article;
  onMarkRead: () => void;
  onNoteChange: (note: string) => void;
}

export default function ArticleItem({
  article,
  onMarkRead,
  onNoteChange,
}: ArticleItemProps) {
  const [expanded, setExpanded] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const [noteText, setNoteText] = useState(article.note);

  const handleToggle = () => {
    setExpanded(!expanded);
    if (!article.isRead) {
      onMarkRead();
    }
  };

  const handleSaveNote = () => {
    onNoteChange(noteText);
    setShowNote(false);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className={cn(
        "group rounded-lg border transition-all",
        article.isRead
          ? "border-slate-100 bg-slate-50/50 dark:border-slate-700/50 dark:bg-slate-800/30"
          : "border-amber-100 bg-amber-50/30 dark:border-amber-900/30 dark:bg-amber-900/10",
      )}
    >
      <div
        className="flex cursor-pointer items-start gap-2 px-3 py-2.5"
        onClick={handleToggle}
      >
        <span className="mt-0.5 flex-shrink-0 text-slate-400 dark:text-slate-500">
          {expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {!article.isRead && (
              <span className="h-2 w-2 flex-shrink-0 rounded-full bg-amber-400" />
            )}
            {article.isRead && (
              <Check className="h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
            )}
            <span
              className={cn(
                "text-sm leading-snug",
                article.isRead
                  ? "text-slate-500 dark:text-slate-400"
                  : "font-medium text-slate-800 dark:text-slate-200",
              )}
            >
              {article.title}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
            {article.date && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatDate(article.date)}
              </span>
            )}
            {article.note && (
              <span className="flex items-center gap-1 text-amber-500 dark:text-amber-400">
                <StickyNote className="h-3 w-3" />
                已备注
              </span>
            )}
          </div>
        </div>

        {article.url && (
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex-shrink-0 text-slate-300 opacity-0 transition-opacity hover:text-amber-500 group-hover:opacity-100 dark:text-slate-600 dark:hover:text-amber-400"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {expanded && (
        <div className="animate-slide-down border-t border-slate-100 px-3 py-2.5 dark:border-slate-700/50">
          {article.summary ? (
            <p className="mb-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {article.summary}
            </p>
          ) : (
            <p className="mb-3 text-xs italic text-slate-400 dark:text-slate-500">
              暂无摘要
            </p>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowNote(!showNote);
              }}
              className={cn(
                "flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors",
                article.note
                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-400 dark:hover:bg-slate-600",
              )}
            >
              <StickyNote className="h-3 w-3" />
              {article.note ? "编辑备注" : "添加备注"}
            </button>

            {!article.isRead && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkRead();
                }}
                className="flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs text-emerald-600 transition-colors hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
              >
                <Check className="h-3 w-3" />
                标记已读
              </button>
            )}
          </div>

          {showNote && (
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="添加备注..."
                className="flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-200 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:focus:border-amber-500 dark:focus:ring-amber-900"
                onClick={(e) => e.stopPropagation()}
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSaveNote();
                }}
                className="rounded-md bg-amber-500 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-500"
              >
                保存
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNote(false);
                }}
                className="rounded-md bg-slate-100 px-2 py-1.5 text-xs text-slate-500 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-400 dark:hover:bg-slate-600"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
